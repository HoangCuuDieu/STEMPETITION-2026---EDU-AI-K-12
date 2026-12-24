"""Resume roadmap generation from a committed checkpoint on each client request."""

import json
import logging
import time
from uuid import uuid4

from fastapi import HTTPException
from psycopg.errors import UniqueViolation
from sqlite3 import IntegrityError

from .database import USE_POSTGRES, connection
from .roadmap_generation import (
    Lesson, Outline, Practice, SourceSelection, assemble_draft, draft_lesson, draft_practice,
    plan_roadmap, select_sources, selected_resources,
)
from .roadmap_review import RoadmapReviewFailure, review_roadmap_objective, review_roadmap_outline
from .roadmap_schema import DraftRoadmap, RoadmapCreationRequest, VerifiedRoadmap
from .student_roadmaps import create_student_roadmap, decode_row

JSON_FIELD = 'CAST(? AS JSONB)' if USE_POSTGRES else '?'
LEASE_SECONDS = 190
LOGGER = logging.getLogger(__name__)


def get_job(db, owner_id, job_id=None):
    if job_id is None:
        row = db.execute("""SELECT * FROM roadmap_generation_jobs WHERE owner_id=?
            ORDER BY CASE WHEN status='active' THEN 0 ELSE 1 END, created_at DESC, id DESC LIMIT 1""", (owner_id,)).fetchone()
    else:
        row = db.execute('SELECT * FROM roadmap_generation_jobs WHERE owner_id=? AND id=?', (owner_id, job_id)).fetchone()
    return decode_row(row, 'request_json', 'checkpoint') if row is not None else None


def job_summary(job):
    if job is None:
        return None
    checkpoint = job['checkpoint']
    return {
        'id': job['id'], 'status': job['status'], 'phase': checkpoint['phase'],
        'objective': checkpoint.get('index', 0) + 1,
        'total': len(checkpoint.get('outline', {}).get('objectives', [])),
        'error': job['error'], 'retryable': bool(job['retryable']),
        'busy': job['lease_until'] > time.time(),
    }


def start_job(owner_id, grade, job_id, request):
    with connection() as db:
        db.execute(f"""INSERT INTO roadmap_generation_jobs
            (id, owner_id, grade, request_json, checkpoint, status)
            VALUES (?, ?, ?, {JSON_FIELD}, {JSON_FIELD}, 'active') ON CONFLICT DO NOTHING""",
            (job_id, owner_id, grade, request.model_dump_json(), '{"phase":"sources"}'))
        job = get_job(db, owner_id, job_id)
        if job is not None and job['request_json'] != request.model_dump(mode='json'):
            raise HTTPException(409, 'Mã yêu cầu đã được dùng cho lộ trình khác.')
        job = job or get_job(db, owner_id)
    if job is None:
        raise HTTPException(409, 'Chưa thể khởi tạo yêu cầu này.')
    return job_summary(job)


def complete_checkpoint(grade, checkpoint):
    return assemble_draft(
        grade, SourceSelection.model_validate(checkpoint['sources']), Outline.model_validate(checkpoint['outline']),
        {key: Lesson.model_validate(value) for key, value in checkpoint['lessons'].items()},
        {key: Practice.model_validate(value) for key, value in checkpoint['practice'].items()},
    )


async def process_checkpoint(request, grade, checkpoint):
    phase = checkpoint['phase']
    index = checkpoint.get('index', 0)
    if phase == 'sources':
        selection = await select_sources(request, grade)
        selected_resources(selection)
        checkpoint.update(phase='outline', sources=selection.model_dump(mode='json'))
    elif phase == 'outline':
        selection = SourceSelection.model_validate(checkpoint['sources'])
        outline = await plan_roadmap(request, grade, selection)
        checkpoint.update(phase='lesson', index=0, outline=outline.model_dump(mode='json'), lessons={}, practice={})
    elif phase in ('lesson', 'practice'):
        selection = SourceSelection.model_validate(checkpoint['sources'])
        outline = Outline.model_validate(checkpoint['outline'])
        objective = outline.objectives[index]
        if phase == 'lesson':
            lesson = await draft_lesson(request, grade, selection, outline, objective)
            checkpoint['lessons'][objective.id] = lesson.model_dump(mode='json')
            checkpoint['phase'] = 'practice'
        else:
            lesson = Lesson.model_validate(checkpoint['lessons'][objective.id])
            practice = await draft_practice(request, grade, selection, outline, objective, lesson)
            checkpoint['practice'][objective.id] = practice.model_dump(mode='json')
            resume = checkpoint.pop('resume_review', None)
            if resume is not None:
                draft = complete_checkpoint(grade, checkpoint)
                checkpoint.update(phase='review', index=resume, draft=draft.model_dump(mode='json'))
            elif index + 1 < len(outline.objectives):
                checkpoint.update(phase='lesson', index=index + 1)
            else:
                draft = complete_checkpoint(grade, checkpoint)
                checkpoint.update(phase='review_outline', index=0, draft=draft.model_dump(mode='json'))
    elif phase == 'review_outline':
        await review_roadmap_outline(DraftRoadmap.model_validate(checkpoint['draft']), request)
        checkpoint.update(phase='review', index=0)
    elif phase == 'review':
        draft = DraftRoadmap.model_validate(checkpoint['draft'])
        await review_roadmap_objective(draft, request, index)
        if index + 1 < len(draft.knowledge_instruction.objectives):
            checkpoint['index'] = index + 1
        else:
            checkpoint['phase'] = 'publish'


async def advance_job(owner_id, job_id, retry=False):
    token = str(uuid4())
    now = int(time.time())
    try:
        with connection() as db:
            job = get_job(db, owner_id, job_id)
            if job is None:
                raise HTTPException(404, 'Không tìm thấy yêu cầu tạo lộ trình.')
            if job['status'] == 'complete' or (job['status'] == 'failed' and not (retry and job['retryable'])):
                return job_summary(job)
            claimed = db.execute("""UPDATE roadmap_generation_jobs
                SET status='active', lease_token=?, lease_until=?, error=NULL
                WHERE owner_id=? AND id=? AND status=? AND lease_until<=?
                AND NOT EXISTS (SELECT 1 FROM roadmap_generation_jobs AS other
                    WHERE other.owner_id=? AND other.status='active' AND other.id<>?)
                RETURNING id""", (token, now + LEASE_SECONDS, owner_id, job_id, job['status'], now, owner_id, job_id)).fetchone()
            if claimed is None:
                return job_summary(get_job(db, owner_id, job_id))
            job = get_job(db, owner_id, job_id)
    except (IntegrityError, UniqueViolation) as exc:
        raise HTTPException(409, 'Đang có một lộ trình khác được chuẩn bị.') from exc

    request = RoadmapCreationRequest.model_validate(job['request_json'])
    checkpoint = job['checkpoint']
    status, error, retryable = 'active', None, 1
    try:
        if checkpoint['phase'] == 'publish':
            status = 'complete'
        else:
            await process_checkpoint(request, job['grade'], checkpoint)
    except RoadmapReviewFailure as exc:
        status, error = 'failed', str(exc.detail)
        if checkpoint['phase'] == 'review':
            checkpoint.update(phase='lesson', resume_review=checkpoint['index'])
        else:
            checkpoint = {'phase': 'sources'}
    except HTTPException as exc:
        status, error = 'failed', str(exc.detail)
        retryable = int(exc.status_code != 422)
    except Exception:
        LOGGER.exception('Roadmap job failed at phase %s', checkpoint['phase'])
        # Preserve the committed point of recovery in case a provider or payload failed unexpectedly.
        status, error = 'failed', 'Bước xử lý gặp lỗi. Hãy thử lại từ bước đã lưu.'
        with connection() as db:
            checkpoint = get_job(db, owner_id, job_id)['checkpoint']

    with connection() as db:
        saved = db.execute(f"""UPDATE roadmap_generation_jobs
            SET status=?, checkpoint={JSON_FIELD}, error=?, retryable=?, lease_until=0, lease_token=NULL
            WHERE id=? AND owner_id=? AND lease_token=? RETURNING id""", (
            status, json.dumps({'phase':'complete'} if status == 'complete' else checkpoint, ensure_ascii=False),
            error, retryable, job_id, owner_id, token,
        )).fetchone()
        if saved is not None and status == 'complete':
            create_student_roadmap(db, USE_POSTGRES, owner_id, job_id,
                generated=VerifiedRoadmap.model_validate(checkpoint['draft']), creation_request=request)
        return job_summary(get_job(db, owner_id, job_id))
