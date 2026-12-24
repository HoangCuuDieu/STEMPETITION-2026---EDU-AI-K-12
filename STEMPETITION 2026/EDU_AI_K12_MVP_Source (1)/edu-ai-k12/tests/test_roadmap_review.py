"""Review a real catalog fixture with isolated, deterministic Gemini responses."""

import asyncio
import json

import pytest

from backend import roadmap_review
from backend.database import connection, init_db
from backend.roadmap_generation import load_catalog
from backend.roadmap_review import ContentReview, ExerciseReview, RoadmapReviewFailure
from backend.roadmap_schema import DraftRoadmap, RoadmapCreationRequest
from backend.student_roadmaps import get_student_roadmap


def review_fixture():
    topics, models = load_catalog()
    source = topics['kb-phys-01']
    model = models['phys-02']
    request = RoadmapCreationRequest(goal='Hiểu chuyển động thẳng biến đổi đều', subject='Vật lý')
    common = dict(topic='Gia tốc', skill_ids=['velocity'], followUp='Bạn giải thích cách xác định dấu của gia tốc được không?')
    exercises = [
        dict(id='number', type='short_answer', question='Xe có vận tốc đầu 2 m/s, gia tốc 2 m/s². Sau 2 s, vận tốc bằng bao nhiêu m/s?',
             correct='6,0', answerKind='number', alternatives=[], explanation='Tính 2 + 2 × 2 = 6.'),
        dict(id='choice', type='multiple_choice', question='Đơn vị SI của gia tốc là gì?',
             options=['m', 's', 'm/s²', 'm/s'], correct='C', explanation='Gia tốc có đơn vị m/s².'),
        dict(id='truth', type='true_false', question='Khi gia tốc không đổi và bằng 0, vận tốc không đổi.',
             correct='true', explanation='Gia tốc là độ biến thiên vận tốc trên một đơn vị thời gian.'),
        dict(id='pairs', type='matching', question='Ghép đại lượng với đơn vị SI.',
             items=['Gia tốc', 'Thời gian', 'Vận tốc'], targets=['s', 'm/s', 'm/s²'], correct='3,1,2',
             explanation='Gia tốc tính bằng m/s², thời gian bằng s, vận tốc bằng m/s.'),
        dict(id='order', type='ordering', question='Sắp xếp các bước cho bài toán sau. Đề yêu cầu đổi về SI trước khi thay số.',
             items=['Thay số và tính', 'Đổi đơn vị về SI', 'Ghi kết quả kèm đơn vị'], correct='2,1,3',
             explanation='Đổi đơn vị, thay số, rồi ghi kết quả.'),
    ]
    draft = DraftRoadmap.model_validate(dict(
        title='Chuyển động thẳng biến đổi đều', subject='Vật lý', grade=10, goal=request.goal,
        knowledge_instruction=dict(general='Chọn chiều dương trước khi dùng công thức.',
            source_topic_ids=[source['id']], source_snapshots=[source],
            related_models=[{key: model[key] for key in ('id', 'label', 'domain')}],
            objectives=[dict(id='velocity', order=1, kind='lesson', title='Tính vận tốc',
                detail='Áp dụng quan hệ vận tốc và gia tốc.',
                source_topic_ids=[source['id']], instruction='Dùng ví dụ từ mô hình.',
                greeting='Bạn muốn ôn cách xác định gia tốc chứ?',
                theory=[dict(kind='rich_text', text='Với gia tốc không đổi, $v=v_0+at$.')],
                knowledge_text='Gia tốc đều làm vận tốc thay đổi đều.',
                skills=[dict(id='velocity', label='Tính và giải thích vận tốc')],
                lab_activities=[dict(model_id=model['id'], setup='Giữ vận tốc đầu, tăng gia tốc.',
                    observe='So sánh vận tốc vào cùng thời điểm.', question='Vận tốc thay đổi ra sao?')],
                exercises=[{**common, **exercise} for exercise in exercises])],
        ),
    ))
    return request, draft


def deterministic_reviewer(draft, *, wrong=False, ambiguous=False, duplicate=False, bad_lesson=False):
    async def review(schema, instruction, inputs):
        if schema is ExerciseReview:
            assert all(not {'correct', 'explanation', 'alternatives'} & question.keys()
                       for question in inputs['questions'])
            answers = [
                dict(id=exercise.id, correct='6.00' if exercise.id == 'number' else exercise.correct,
                     explanation='Kết quả giải độc lập.')
                for exercise in draft.knowledge_instruction.objectives[0].exercises
            ]
            if wrong:
                answers[0]['correct'] = '8'
            if ambiguous:
                answers[0]['correct'] = None
            if duplicate:
                answers.append(answers[0])
            return ExerciseReview.model_validate(dict(answers=answers))
        assert schema is ContentReview
        if 'lesson_and_practice' in inputs:
            assert inputs['models'][0]['id'] == 'phys-02'
            assert inputs['models'][0]['parameters']
            if bad_lesson:
                return ContentReview(approved=False, issues=['Ví dụ chưa nêu điều kiện gia tốc không đổi.'])
        return ContentReview(approved=True, issues=[])
    return review


@pytest.fixture
def owner(tmp_path, monkeypatch):
    from backend import config

    monkeypatch.setattr(config, 'DB_PATH', tmp_path / 'roadmap-review.db')
    init_db()
    with connection() as db:
        db.execute("""INSERT INTO users(id,name,email,password_hash,role,grade)
            VALUES ('owner','Test','test@example.test','unused','student',10)""")
    return 'owner'


def test_publish_checks_all_exercise_types_and_can_read_saved_result(owner, monkeypatch):
    request, draft = review_fixture()
    monkeypatch.setattr(roadmap_review, 'ask_stage', deterministic_reviewer(draft))
    saved = asyncio.run(roadmap_review.verify_and_save_roadmap(owner, 'reviewed', request, draft))
    assert len(saved['knowledge_instruction']['objectives'][0]['exercises']) == 5

    async def unexpected(*args, **kwargs):
        pytest.fail('Already published requests should not call Gemini again')

    monkeypatch.setattr(roadmap_review, 'build_roadmap_draft', unexpected)
    reused = asyncio.run(roadmap_review.generate_student_roadmap(owner, 'reviewed', request, 10))
    assert reused['id'] == saved['id']
    with connection() as db:
        assert get_student_roadmap(db, owner, saved['id']) is not None
        assert get_student_roadmap(db, 'other', saved['id']) is None


@pytest.mark.parametrize('failure', ['wrong', 'ambiguous', 'duplicate', 'bad_lesson', 'source'])
def test_failed_review_does_not_publish(owner, monkeypatch, failure):
    request, draft = review_fixture()
    if failure == 'source':
        draft.knowledge_instruction.source_snapshots[0] = {
            **draft.knowledge_instruction.source_snapshots[0], 'summary': 'Đoạn trích bị thay đổi.',
        }
    else:
        monkeypatch.setattr(roadmap_review, 'ask_stage', deterministic_reviewer(draft, **{failure: True}))
    with pytest.raises(RoadmapReviewFailure):
        asyncio.run(roadmap_review.verify_and_save_roadmap(owner, 'unreviewed', request, draft))
    with connection() as db:
        assert get_student_roadmap(db, owner, 'unreviewed') is None
