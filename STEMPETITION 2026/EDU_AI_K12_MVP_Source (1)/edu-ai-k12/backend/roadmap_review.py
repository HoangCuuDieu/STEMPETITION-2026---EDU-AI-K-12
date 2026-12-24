"""Independent source and exercise checks before saving a generated roadmap."""

import re
import unicodedata
from decimal import Decimal

from fastapi import HTTPException

from .database import USE_POSTGRES, connection
from .roadmap_generation import ask_stage, build_roadmap_draft, load_catalog
from .roadmap_instructions import SOLVE_PRACTICE, VERIFY_LESSON, VERIFY_OUTLINE
from .roadmap_schema import DraftRoadmap, RoadmapCreationRequest, RoadmapData, StableId, Text, VerifiedRoadmap
from .student_roadmaps import create_student_roadmap, get_student_roadmap

DECIMAL = re.compile(r'[+-]?(?:[0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)')
SOLVER_FIELDS = {'id', 'type', 'question', 'options', 'items', 'targets', 'figure', 'answerKind'}


class ContentReview(RoadmapData):
    approved: bool
    issues: list[Text]


class SolvedExercise(RoadmapData):
    id: StableId
    correct: str | None
    explanation: Text


class ExerciseReview(RoadmapData):
    answers: list[SolvedExercise]


class RoadmapReviewFailure(HTTPException):
    def __init__(self, stage: str, issues: list[str]):
        self.stage = stage
        self.issues = issues
        super().__init__(422, f'Lộ trình chưa đạt bước {stage}. ' + ' '.join(issues[:3]))


def normalized_text(value: str):
    return ' '.join(unicodedata.normalize('NFC', value).split()).replace('−', '-')


def answers_agree(exercise, solved):
    if solved is None:
        return False
    if exercise.type != 'short_answer':
        return solved.strip() == exercise.correct
    solved = normalized_text(solved)
    for accepted in (exercise.correct, *(exercise.alternatives or [])):
        accepted = normalized_text(accepted)
        if solved == accepted:
            return True
        if exercise.answerKind == 'number' and DECIMAL.fullmatch(solved) and DECIMAL.fullmatch(accepted):
            if Decimal(solved.replace(',', '.')) == Decimal(accepted.replace(',', '.')):
                return True
    return False


def require_approval(stage: str, review: ContentReview):
    if not review.approved or review.issues:
        raise RoadmapReviewFailure(stage, review.issues or ['Chưa có đủ căn cứ để duyệt nội dung.'])


async def review_roadmap_outline(draft: DraftRoadmap, request: RoadmapCreationRequest):
    knowledge = draft.knowledge_instruction
    catalog_topics, catalog_models = load_catalog()
    if any(catalog_topics.get(snapshot['id']) != snapshot for snapshot in knowledge.source_snapshots):
        raise RoadmapReviewFailure('đối chiếu nguồn', ['Bản chụp chuyên đề không khớp Kho kiến thức.'])
    for model in knowledge.related_models:
        entry = catalog_models.get(model.id)
        if entry is None or any(entry[key] != value for key, value in model.model_dump().items()):
            raise RoadmapReviewFailure('đối chiếu mô hình', ['Mô hình liên kết không khớp danh mục.'])

    overview = [
        objective.model_dump(mode='json', exclude={'theory', 'exercises', 'greeting', 'instruction', 'lab_activities'})
        for objective in knowledge.objectives
    ]
    require_approval('kiểm tra kết cấu', await ask_stage(ContentReview, VERIFY_OUTLINE, {
        'request': request.model_dump(mode='json'),
        'grade': draft.grade,
        'subject': draft.subject,
        'goal': draft.goal,
        'sources': knowledge.source_snapshots,
        'outline': overview,
        'general': knowledge.general,
    }))

async def review_roadmap_objective(draft: DraftRoadmap, request: RoadmapCreationRequest, index: int):
    knowledge = draft.knowledge_instruction
    catalog_topics, catalog_models = load_catalog()
    objective = knowledge.objectives[index]
    overview = [
        item.model_dump(mode='json', exclude={'theory', 'exercises', 'greeting', 'instruction', 'lab_activities'})
        for item in knowledge.objectives[:index]
    ]
    stage = f'kiểm tra mục tiêu {objective.order} ({objective.title})'
    questions = [
        exercise.model_dump(mode='json', include=SOLVER_FIELDS, exclude_none=True)
        for exercise in objective.exercises
    ]
    solved = await ask_stage(ExerciseReview, SOLVE_PRACTICE, {'questions': questions})
    by_id = {answer.id: answer for answer in solved.answers}
    if len(by_id) != len(solved.answers) or set(by_id) != {exercise.id for exercise in objective.exercises}:
        raise RoadmapReviewFailure(stage, ['Lượt giải độc lập chưa trả đủ kết quả khớp với từng câu.'])
    discrepancies = [
        f'Câu {exercise.id} có đáp án chưa được xác nhận ({by_id[exercise.id].explanation}).'
        for exercise in objective.exercises if not answers_agree(exercise, by_id[exercise.id].correct)
    ]
    if discrepancies:
        raise RoadmapReviewFailure(stage, discrepancies)
    require_approval(stage, await ask_stage(ContentReview, VERIFY_LESSON, {
        'request': request.model_dump(mode='json'),
        'grade': draft.grade,
        'general': knowledge.general,
        'prior_knowledge': overview,
        'sources': [catalog_topics[source_id] for source_id in (objective.source_topic_ids or knowledge.source_topic_ids)],
        'models': [catalog_models[model_id] for model_id in dict.fromkeys(
            activity.model_id for activity in objective.lab_activities
        )],
        'lesson_and_practice': objective.model_dump(mode='json', exclude_none=True),
        'independent_solutions': solved.model_dump(mode='json'),
    }))


async def verify_roadmap_draft(draft: DraftRoadmap, request: RoadmapCreationRequest) -> VerifiedRoadmap:
    await review_roadmap_outline(draft, request)
    for index in range(len(draft.knowledge_instruction.objectives)):
        await review_roadmap_objective(draft, request, index)
    return VerifiedRoadmap.model_validate(draft.model_dump(mode='json', exclude_none=True))


async def verify_and_save_roadmap(owner_id: str, roadmap_id: str, request: RoadmapCreationRequest, draft: DraftRoadmap):
    """Persist a finished draft after successful review in all objectives."""
    verified = await verify_roadmap_draft(draft, request)
    with connection() as db:
        return create_student_roadmap(
            db, USE_POSTGRES, owner_id, roadmap_id, generated=verified, creation_request=request,
        )


async def generate_student_roadmap(owner_id: str, roadmap_id: str, request: RoadmapCreationRequest, grade: int | None):
    """Full pipeline for the future job runner. The caller owns authentication and rate limits."""
    with connection() as db:
        saved = get_student_roadmap(db, owner_id, roadmap_id)
    if saved is not None:
        if saved['creation_request'] != request.model_dump(mode='json'):
            raise HTTPException(409, 'Mã yêu cầu này đã được dùng cho một lộ trình khác.')
        return saved
    draft = await build_roadmap_draft(request, grade)
    return await verify_and_save_roadmap(owner_id, roadmap_id, request, draft)
