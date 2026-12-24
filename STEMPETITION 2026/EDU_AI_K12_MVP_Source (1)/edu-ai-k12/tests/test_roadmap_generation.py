"""Generation tests use a stubbed Gemini response and the real EduMind catalog."""

import asyncio
import json

import pytest
from fastapi import HTTPException

from backend import roadmap_generation as generation
from backend.roadmap_schema import DraftRoadmap, RoadmapCreationRequest, VerifiedRoadmap


def test_roadmap_draft_uses_catalog_content_and_model_controls(monkeypatch):
    topics, models = generation.load_catalog()
    source = topics['kb-phys-01']
    request = RoadmapCreationRequest(
        goal='Giải thích chuyển động thẳng biến đổi đều',
        subject='Vật lý', objective_count=1, preferences='Có ví dụ về xe và đồ thị.',
    )
    results = iter([
        dict(status='supported', sources=[dict(
            source_id=source['id'], scope='core', coverage='Chuyển động có gia tốc không đổi',
            excerpt=source['title'],
        )], models=[dict(model_id='phys-02', source_id=source['id'], purpose='Quan sát ảnh hưởng của gia tốc')]),
        dict(title='Chuyển động thẳng biến đổi đều', subject='Vật lý', goal=request.goal,
             general='Xác định chiều dương trước khi xét dấu.', objectives=[dict(
                 id='constant-acceleration', order=1, kind='lesson', title='Hiểu gia tốc không đổi',
                 detail='Tính vận tốc sau một khoảng thời gian.', source_topic_ids=[source['id']],
                 model_ids=['phys-02'], skills=[dict(id='velocity', label='Tính vận tốc')],
             )]),
        dict(instruction='Giúp học sinh xét dấu gia tốc.', greeting='Bạn muốn bắt đầu từ phần nào?',
             theory=[dict(kind='rich_text', text='Với gia tốc không đổi, $v=v_0+at$.')],
             knowledge_text='Vận tốc biến đổi đều theo thời gian khi gia tốc không đổi.',
             lab_activities=[dict(model_id='phys-02',
                 setup='Giữ vận tốc đầu và tăng gia tốc từ 2 đến 4 m/s².',
                 observe='So sánh vận tốc ở cùng một thời điểm.',
                 question='Vận tốc thay đổi thế nào khi gia tốc tăng?')]),
        dict(exercises=[dict(id='velocity-a', skill_ids=['velocity'], type='short_answer',
             topic='Gia tốc', question='Xe có vận tốc đầu 2 m/s, gia tốc 2 m/s². Sau 2 s, vận tốc bằng bao nhiêu m/s?',
             correct='6', answerKind='number', alternatives=[], explanation='Tính 2 + 2 × 2 = 6.',
             followUp='Gia tốc âm có tác dụng gì nếu vận tốc vẫn dương?')]),
    ])
    calls = []

    async def fake_generate(parts, instruction, *, json_mode, max_output_tokens, response_schema):
        assert json_mode
        assert 'Lược đồ JSON' in instruction
        calls.append(json.loads(parts[0]['text']))
        return json.dumps(next(results), ensure_ascii=False)

    monkeypatch.setattr(generation, 'generate', fake_generate)
    result = asyncio.run(generation.build_roadmap_draft(request, 10))
    assert type(result) is DraftRoadmap and not isinstance(result, VerifiedRoadmap)
    assert len(calls) == 4
    assert calls[1]['request']['preferences'] == request.preferences
    assert calls[2]['models'][0]['parameters'] == models['phys-02']['parameters']
    assert {parameter['key'] for parameter in calls[2]['models'][0]['parameters']} == {'v0', 'a'}
    assert 'v_0+at' in calls[3]['lesson']['theory'][0]['text']
    assert result.knowledge_instruction.source_snapshots == [source]
    assert result.knowledge_instruction.related_models[0].id == 'phys-02'
    assert result.knowledge_instruction.objectives[0].lab_activities[0].model_id == 'phys-02'
    assert result.knowledge_instruction.objectives[0].exercises[0].correct == '6'


@pytest.mark.parametrize('response,status', [
    ({'status':'unsupported', 'message':'Chưa có chuyên đề trực tiếp về nội dung trọng tâm.'}, 422),
    ({'status':'supported', 'sources':[{'source_id':'fake-source', 'scope':'core',
       'coverage':'Nội dung', 'excerpt':'Tên chuyên đề'}]}, 502),
    ({'status':'supported', 'sources':[{'source_id':'kb-phys-01', 'scope':'core',
       'coverage':'Nội dung', 'excerpt':'Đoạn trích này không có trong Kho kiến thức'}]}, 502),
    ({'status':'supported', 'sources':[{'source_id':'kb-phys-01', 'scope':'core',
       'coverage':'Nội dung', 'excerpt':'Chuyển động thẳng với gia tốc không đổi'}],
      'models':[{'model_id':'fake-model', 'source_id':'kb-phys-01', 'purpose':'Quan sát'}]}, 502),
])
def test_roadmap_stops_on_missing_or_invented_sources(monkeypatch, response, status):
    calls = 0

    async def fake_generate(parts, instruction, *, json_mode, max_output_tokens, response_schema):
        nonlocal calls
        calls += 1
        return json.dumps(response)

    monkeypatch.setattr(generation, 'generate', fake_generate)
    with pytest.raises(HTTPException) as exc:
        asyncio.run(generation.build_roadmap_draft(RoadmapCreationRequest(goal='Tìm hiểu chủ đề'), 10))
    assert exc.value.status_code == status
    assert calls == 1


def test_stage_retries_only_invalid_payload_with_schema_and_feedback(monkeypatch):
    output = iter([{'theory': ['Đoạn văn chưa có trường kind.']},
                   {'theory': [{'kind':'rich_text','text':'Ví dụ đúng.'}]}])
    calls = []

    async def fake_generate(parts, instruction, **kwargs):
        calls.append((parts, instruction, kwargs))
        return json.dumps(dict(instruction='Giải thích', greeting='Xin chào', knowledge_text='Ôn tập', **next(output)))

    monkeypatch.setattr(generation, 'generate', fake_generate)
    result = asyncio.run(generation.ask_stage(generation.Lesson, 'Bài học', {'goal':'Ôn tập'}))
    assert result.theory[0].text == 'Ví dụ đúng.'
    assert len(calls) == 2 and calls[0][0] == calls[1][0]
    assert 'theory.0' in calls[1][1]
    assert 'Đoạn văn chưa có trường kind.' not in calls[1][1]
    contract = calls[0][2]['response_schema']
    assert 'theory' in contract['required']
    assert '$ref' not in json.dumps(contract)
    assert contract['properties']['theory']['items']['anyOf'][1]['properties']['figure']['required'] == ['kind','caption','points']


def test_stage_identifies_invalid_field_after_retry(monkeypatch):
    calls = []

    async def fake_generate(parts, instruction, **kwargs):
        calls.append(instruction)
        return '{"exercises":[{"id":"q1"}]}'

    monkeypatch.setattr(generation, 'generate', fake_generate)
    with pytest.raises(HTTPException) as failure:
        asyncio.run(generation.ask_stage(generation.Practice, 'Bài tập', {}))
    assert len(calls) == 2
    assert 'soạn bài tập' in failure.value.detail and 'exercises.0.skill_ids' in failure.value.detail


def test_generation_distinguishes_token_limit_from_validation(monkeypatch):
    from backend import ai

    class StubClient:
        def __init__(self, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def post(self, url, headers, json):
            assert json['generationConfig']['responseJsonSchema']['properties']['sources']
            return ai.httpx.Response(200, json={'candidates':[{
                'finishReason':'MAX_TOKENS', 'content':{'parts':[{'text':'{"sources":'}]},
            }]})

    monkeypatch.setattr(ai,'GEMINI_API_KEY','fixture')
    monkeypatch.setattr(ai.httpx,'AsyncClient',StubClient)
    with pytest.raises(HTTPException) as failure:
        asyncio.run(generation.ask_stage(generation.SourceSelection,'Chọn nguồn',{}))
    assert 'giới hạn đầu ra' in failure.value.detail
