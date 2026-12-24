"""Draft a roadmap using Gemini and the server-owned EduMind catalog.

The source, outline, lesson, and practice calls are independent checkpoints.
Drafts stay outside the published student roadmap table until reviewed.
"""

import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal, TypeVar

from fastapi import HTTPException
from pydantic import Field, ValidationError

from .ai import generate, parse_json_response, CHEMISTRY_TERMINOLOGY
from .roadmap_instructions import COMMON, DIAGRAM, LESSON, OUTLINE, PRACTICE, SOURCE_SELECTION
from .roadmap_schema import (
    DraftRoadmap, RoadmapCreationRequest, RoadmapData, RoadmapExercise, RoadmapLabActivity, RoadmapSkill,
    StableId, Text, TheoryDiagram, TheoryText,
)
from .roadmaps import pythagore_seed

CATALOG_PATH = Path(__file__).with_name('data') / 'roadmap_catalog.json'
Result = TypeVar('Result', bound=RoadmapData)


class SourcePick(RoadmapData):
    source_id: StableId
    scope: Literal['core', 'supporting']
    coverage: Text
    excerpt: Text


class ModelPick(RoadmapData):
    model_id: StableId
    source_id: StableId
    purpose: Text


class SourceSelection(RoadmapData):
    status: Literal['supported', 'unsupported']
    message: str = ''
    sources: list[SourcePick] = Field(default_factory=list)
    models: list[ModelPick] = Field(default_factory=list, max_length=4)


class ObjectivePlan(RoadmapData):
    id: StableId
    order: int = Field(ge=1)
    title: Text
    detail: Text
    kind: Literal['lesson', 'review', 'assessment']
    prerequisite_ids: list[StableId] = Field(default_factory=list)
    unlock_after: list[StableId] = Field(default_factory=list)
    source_topic_ids: list[StableId] = Field(default_factory=list)
    model_ids: list[StableId] = Field(default_factory=list)
    skills: list[RoadmapSkill] = Field(min_length=1)


class Outline(RoadmapData):
    title: Text
    subject: Text
    goal: Text
    general: Text
    objectives: list[ObjectivePlan] = Field(min_length=1)


class Lesson(RoadmapData):
    instruction: Text
    greeting: Text
    theory: list[Annotated[TheoryText | TheoryDiagram, Field(discriminator='kind')]] = Field(min_length=1)
    knowledge_text: Text
    lab_activities: list[RoadmapLabActivity] = Field(default_factory=list)


class Practice(RoadmapData):
    exercises: list[RoadmapExercise] = Field(min_length=1, max_length=10)


@lru_cache(maxsize=1)
def load_catalog():
    with CATALOG_PATH.open(encoding='utf-8') as file:
        catalog = json.load(file)
    return {topic['id']: topic for topic in catalog['topics']}, {model['id']: model for model in catalog['models']}


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


async def ask_stage(schema: type[Result], instruction: str, inputs: dict) -> Result:
    full_instruction = (
        COMMON + '\n' + CHEMISTRY_TERMINOLOGY + '\n' + instruction
        + '\nLược đồ JSON bắt buộc:\n' + dump(schema.model_json_schema())
    )
    text = await generate([{'text': dump(inputs)}], full_instruction, json_mode=True, max_output_tokens=8192)
    try:
        return schema.model_validate(parse_json_response(text))
    except ValidationError as exc:
        raise HTTPException(502, 'Gemini trả về bản nháp lộ trình sai cấu trúc.') from exc


def invalid_stage(message):
    return HTTPException(502, message)


def source_texts(topic):
    return [topic.get(key, '') for key in ('title', 'summary', 'methodHint', 'stepScaffold')] + topic['formulasLatex']


def meaningful_excerpt(excerpt):
    return ' '.join(excerpt.casefold().split())


def validate_selection(selection, topics, models):
    if selection.status == 'unsupported':
        if not selection.message.strip():
            raise invalid_stage('Gemini chưa nêu nội dung Kho kiến thức còn thiếu.')
        return selection
    seen = set()
    core = False
    for pick in selection.sources:
        topic = topics.get(pick.source_id)
        excerpt = meaningful_excerpt(pick.excerpt)
        if topic is None or pick.source_id in seen or not any(
            excerpt in meaningful_excerpt(text) for text in source_texts(topic)
        ):
            raise invalid_stage('Gemini dẫn chuyên đề hoặc đoạn trích chưa có trong Kho kiến thức.')
        seen.add(pick.source_id)
        core |= pick.scope == 'core'
    if not core:
        raise invalid_stage('Gemini chưa xác định được chuyên đề nguồn cho kiến thức trọng tâm.')
    model_ids = set()
    for pick in selection.models:
        if pick.model_id not in models or pick.source_id not in seen or pick.model_id in model_ids:
            raise invalid_stage('Gemini đề xuất mô hình chưa có trong danh mục hoặc thiếu nguồn liên quan.')
        model_ids.add(pick.model_id)
    return selection


async def select_sources(request: RoadmapCreationRequest, grade: int | None):
    topics, models = load_catalog()
    selection = await ask_stage(SourceSelection, SOURCE_SELECTION, {
        'request': request.model_dump(mode='json'),
        'account_grade': grade,
        'topics': list(topics.values()),
        'models': [{key: model[key] for key in ('id', 'domain', 'label', 'description')} for model in models.values()],
    })
    return validate_selection(selection, topics, models)


def selected_resources(selection):
    topics, models = load_catalog()
    validate_selection(selection, topics, models)
    if selection.status == 'unsupported':
        raise HTTPException(422, 'Kho kiến thức chưa đủ nội dung cho mục tiêu này. ' + selection.message)
    return (
        {pick.source_id: topics[pick.source_id] for pick in selection.sources},
        {pick.model_id: models[pick.model_id] for pick in selection.models},
    )


async def plan_roadmap(request: RoadmapCreationRequest, grade: int | None, selection: SourceSelection):
    topics, models = selected_resources(selection)
    template = pythagore_seed()['knowledge_instruction']
    outline = await ask_stage(Outline, OUTLINE, {
        'request': request.model_dump(mode='json'),
        'account_grade': grade,
        'source_decisions': selection.model_dump(mode='json'),
        'topics': topics,
        'models': models,
        'example_progression': [
            {key: objective[key] for key in ('id', 'order', 'title', 'detail', 'kind', 'unlock_after')}
            for objective in template['objectives']
        ],
    })
    if len(outline.objectives) > 12:
        raise invalid_stage('Mỗi lộ trình hỗ trợ tối đa 12 mục tiêu.')
    if request.objective_count is not None and len(outline.objectives) != request.objective_count:
        raise invalid_stage('Số mục tiêu trong bản nháp không khớp yêu cầu.')
    if outline.subject not in {topic['subject'] for topic in topics.values()}:
        raise invalid_stage('Môn học trong lộ trình không khớp chuyên đề nguồn.')
    seen = set()
    used_sources = set()
    model_sources = {model.model_id: model.source_id for model in selection.models}
    for order, objective in enumerate(outline.objectives, 1):
        if (
            objective.order != order or objective.id in seen
            or not set(objective.prerequisite_ids + objective.unlock_after) <= seen
            or not set(objective.source_topic_ids) <= topics.keys()
            or not set(objective.model_ids) <= models.keys()
            or any(model_sources[model] not in objective.source_topic_ids for model in objective.model_ids)
            or len({skill.id for skill in objective.skills}) != len(objective.skills)
        ):
            raise invalid_stage('Bản nháp có mục tiêu, điều kiện tiên quyết hoặc nguồn tham chiếu không hợp lệ.')
        seen.add(objective.id)
        used_sources.update(objective.source_topic_ids)
    if not {pick.source_id for pick in selection.sources if pick.scope == 'core'} <= used_sources:
        raise invalid_stage('Bản nháp chưa đưa đủ chuyên đề trọng tâm vào các mục tiêu.')
    return outline


def objective_inputs(request, grade, selection, outline, objective):
    topics, models = selected_resources(selection)
    return {
        'account_grade': grade,
        'learning_preferences': request.preferences,
        'roadmap_goal': outline.goal,
        'general_knowledge': outline.general,
        'prior_objectives': [
            {'id': previous.id, 'title': previous.title, 'skills': [skill.label for skill in previous.skills]}
            for previous in outline.objectives if previous.order < objective.order
        ],
        'objective': objective.model_dump(mode='json'),
        'topics': [topics[key] for key in objective.source_topic_ids],
        'models': [models[key] for key in objective.model_ids],
    }


async def draft_lesson(request, grade, selection, outline, objective):
    inputs = objective_inputs(request, grade, selection, outline, objective)
    lesson = await ask_stage(Lesson, LESSON + '\n' + DIAGRAM, inputs)
    if {activity.model_id for activity in lesson.lab_activities} != set(objective.model_ids):
        raise invalid_stage('Hoạt động quan sát không khớp các mô hình của mục tiêu.')
    return lesson


async def draft_practice(request, grade, selection, outline, objective, lesson):
    inputs = objective_inputs(request, grade, selection, outline, objective)
    inputs['lesson'] = lesson.model_dump(mode='json')
    practice = await ask_stage(Practice, PRACTICE + '\n' + DIAGRAM, inputs)
    skills = {skill.id for skill in objective.skills}
    limit = 10 if objective.kind == 'assessment' else 7
    exercises = practice.exercises
    if (len(exercises) > limit or len({exercise.id for exercise in exercises}) != len(exercises)
            or any(not set(exercise.skill_ids) <= skills for exercise in exercises)):
        raise invalid_stage('Bài tập vượt giới hạn, trùng mã hoặc kiểm tra kĩ năng ngoài mục tiêu.')
    return practice


def assemble_draft(grade, selection, outline, lessons, practice):
    topics, models = selected_resources(selection)
    objectives = []
    for objective in outline.objectives:
        item = objective.model_dump(mode='json', exclude={'model_ids'})
        item.update(lessons[objective.id].model_dump(mode='json'))
        item.update(practice[objective.id].model_dump(mode='json', exclude_none=True))
        objectives.append(item)
    used_models = {activity.model_id for lesson in lessons.values() for activity in lesson.lab_activities}
    try:
        return DraftRoadmap.model_validate({
            'title': outline.title,
            'subject': outline.subject,
            'grade': grade,
            'goal': outline.goal,
            'knowledge_instruction': {
                'general': outline.general,
                'source_topic_ids': list(topics),
                'source_snapshots': list(topics.values()),
                'related_models': [
                    {key: model[key] for key in ('id', 'domain', 'label')}
                    for model in models.values() if model['id'] in used_models
                ],
                'objectives': objectives,
            },
        })
    except ValidationError as exc:
        raise invalid_stage('Không thể ghép bản nháp vào định dạng lộ trình.') from exc



async def build_roadmap_draft(request: RoadmapCreationRequest, grade: int | None) -> DraftRoadmap:
    """Run the complete draft pipeline without publishing or accepting any client-supplied sources."""
    selection = await select_sources(request, grade)
    outline = await plan_roadmap(request, grade, selection)
    lessons = {}
    practice = {}
    for objective in outline.objectives:
        lesson = await draft_lesson(request, grade, selection, outline, objective)
        lessons[objective.id] = lesson
        practice[objective.id] = await draft_practice(request, grade, selection, outline, objective, lesson)
    return assemble_draft(grade, selection, outline, lessons, practice)
