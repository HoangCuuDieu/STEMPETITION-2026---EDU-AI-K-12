"""Exercise the public, resumable generation and private reading flow."""
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend import config, roadmap_generation, roadmap_review
from backend.database import init_db
from backend.main import app
from backend.roadmap_instructions import LESSON, OUTLINE, PRACTICE, SOURCE_SELECTION
from backend.roadmap_review import ContentReview, ExerciseReview
from test_roadmap_review import review_fixture


def stub_generation(monkeypatch, fail_outline=False):
    import json

    request, draft = review_fixture()
    source = draft.knowledge_instruction.source_snapshots[0]
    objective = draft.knowledge_instruction.objectives[0]
    calls = []

    async def generate(parts, instruction, *, json_mode, max_output_tokens, response_schema):
        assert json_mode
        if SOURCE_SELECTION in instruction:
            calls.append('sources')
            result = {'status':'supported', 'sources':[{
                'source_id':source['id'], 'scope':'core', 'coverage':source['summary'], 'excerpt':source['title'],
            }], 'models':[{'model_id':'phys-02','source_id':source['id'],'purpose':'Quan sát vận tốc'}]}
        elif OUTLINE in instruction:
            calls.append('outline')
            if fail_outline and calls.count('outline') == 1:
                raise HTTPException(503, 'Gemini tạm thời bận.')
            plan = objective.model_dump(mode='json', include={
                'id','order','title','detail','kind','source_topic_ids','prerequisite_ids','unlock_after','skills',
            })
            result = dict(title=draft.title, subject=draft.subject, goal=draft.goal,
                          general=draft.knowledge_instruction.general, objectives=[{**plan,'model_ids':['phys-02']}])
        elif LESSON in instruction:
            calls.append('lesson')
            result = objective.model_dump(mode='json', include={
                'instruction','greeting','theory','knowledge_text','lab_activities',
            })
        elif PRACTICE in instruction:
            calls.append('practice')
            result = {'exercises':[exercise.model_dump(mode='json', exclude_none=True) for exercise in objective.exercises]}
        else:
            raise AssertionError('Unknown generation stage')
        return json.dumps(result, ensure_ascii=False)

    async def review(schema, instruction, inputs):
        if schema is ContentReview:
            calls.append('review')
            return ContentReview(approved=True, issues=[])
        assert schema is ExerciseReview
        assert all('correct' not in exercise for exercise in inputs['questions'])
        calls.append('solve')
        return ExerciseReview.model_validate({
            'answers':[{'id':exercise.id,'correct':exercise.correct,'explanation':exercise.explanation}
                       for exercise in objective.exercises],
        })

    monkeypatch.setattr(config,'GEMINI_API_KEY','test-fixture')
    monkeypatch.setattr(roadmap_generation,'generate',generate)
    monkeypatch.setattr(roadmap_review,'ask_stage',review)
    return request, calls


def test_generation_checkpoint_retry_publish_and_open(tmp_path, monkeypatch):
    monkeypatch.setattr(config,'DB_PATH',tmp_path/'generation.db')
    init_db()
    request, calls = stub_generation(monkeypatch, fail_outline=True)
    headers = {'X-Requested-With':'XMLHttpRequest'}
    with TestClient(app) as account, TestClient(app) as stranger:
        for index, client in enumerate((account,stranger)):
            result = client.post('/api/auth/register', headers=headers, json={
                'name':'Kiểm thử lộ trình','email':f'roadmap{index}@example.com',
                'password':'example-password-2026','role':'student','grade':10,
            })
            assert result.status_code == 200, result.text
        job_id = str(uuid4())
        start = '/api/roadmap/generation'
        url = f'{start}/{job_id}/advance'
        assert account.post(start, headers=headers, json={'id':job_id,'plan':request.model_dump()}).json()['phase'] == 'sources'
        assert stranger.post(url, headers=headers, json={}).status_code == 404
        assert account.post(url, headers=headers, json={}).json()['phase'] == 'outline'
        failed = account.post(url, headers=headers, json={}).json()
        assert failed['status'] == 'failed' and failed['phase'] == 'outline'
        assert account.get(start).json()['id'] == job_id
        assert account.get('/api/roadmap/student').json() == []
        assert account.post(url, headers=headers, json={'retry':True}).json()['phase'] == 'lesson'
        for phase in ('practice', 'review_outline', 'review', 'publish', 'complete'):
            step = account.post(url, headers=headers, json={})
            assert step.json()['phase'] == phase, step.text
        assert calls == ['sources', 'outline', 'outline', 'lesson', 'practice', 'review', 'solve', 'review']
        assert account.post(url, headers=headers, json={}).json()['status'] == 'complete'
        record = f'/api/roadmap/student/{job_id}'
        assert stranger.get(record).status_code == 404
        assert account.get('/api/roadmap/student').json()[0]['objective_count'] == 1
        assert account.post(record+'/progress', headers=headers,json={'completed_objective_ids':['velocity']}).status_code == 200
        roadmap = account.get(record).json()
        assert roadmap['completed_objective_ids'] == ['velocity']
        assert roadmap['knowledge_instruction']['related_models'][0]['id'] == 'phys-02'
        assert len(roadmap['knowledge_instruction']['objectives'][0]['exercises']) == 5
