"""Version 1 contract for generated, verified roadmap content."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from .ai import valid_quiz_figure, valid_quiz_items

StableId = Annotated[str, StringConstraints(pattern=r'^[a-zA-Z0-9_-]{1,80}$')]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class RoadmapData(BaseModel):
    model_config = ConfigDict(extra='forbid')


class RoadmapCreationRequest(RoadmapData):
    goal: Annotated[Text, Field(max_length=2000)]
    subject: str | None = None
    objective_count: int | None = Field(default=None, ge=1, le=12)
    preferences: str = Field(default='', max_length=2000)


class LearningObservation(RoadmapData):
    objective_id: StableId
    skill_id: StableId
    note: Text


class AdaptiveInstruction(RoadmapData):
    learning_preferences: list[Text] = Field(default_factory=list)
    knowledge_to_improve: list[LearningObservation] = Field(default_factory=list)
    knowledge_to_advance: list[LearningObservation] = Field(default_factory=list)


class RelatedModel(RoadmapData):
    domain: Literal['math', 'physics', 'chemistry']
    id: StableId
    label: Text


class TheoryText(RoadmapData):
    kind: Literal['rich_text']
    text: Text


class TheoryDiagram(RoadmapData):
    kind: Literal['diagram']
    figure: dict

    @model_validator(mode='after')
    def check_figure(self):
        if not valid_quiz_figure(self.figure):
            raise ValueError('Invalid roadmap diagram')
        return self


class RoadmapExercise(RoadmapData):
    id: StableId
    skill_ids: list[StableId] = Field(min_length=1)
    type: Literal['multiple_choice', 'short_answer', 'true_false', 'matching', 'ordering']
    topic: Text
    question: Text
    correct: Text
    explanation: Text
    followUp: Text
    options: list[Text] | None = None
    items: list[Text] | None = None
    targets: list[Text] | None = None
    alternatives: list[Text] | None = None
    answerKind: Literal['text', 'number'] | None = None
    figure: dict | None = None

    @model_validator(mode='after')
    def check_format(self):
        if self.figure is not None and not valid_quiz_figure(self.figure):
            raise ValueError('Invalid exercise diagram')
        if self.type == 'multiple_choice':
            options = self.options or []
            valid = self.correct in ('A', 'B', 'C', 'D') and len(options) == 4 and len({item.casefold() for item in options}) == 4
        elif self.type == 'true_false':
            valid = self.correct in ('true', 'false')
        elif self.type == 'short_answer':
            valid = self.answerKind is not None and self.alternatives is not None
        else:
            items = self.items or []
            matching = self.type == 'matching'
            valid = (
                valid_quiz_items(items, 3, 5 if matching else 8)
                and (not matching or valid_quiz_items(self.targets, len(items), len(items)))
                and sorted(self.correct.split(',')) == [str(i) for i in range(1, len(items) + 1)]
            )
        if not valid:
            raise ValueError('Exercise fields do not match its format')
        return self


class RoadmapSkill(RoadmapData):
    id: StableId
    label: Text


class RoadmapLabActivity(RoadmapData):
    model_id: StableId
    setup: Text
    observe: Text
    question: Text


class RoadmapObjective(RoadmapData):
    id: StableId
    order: int = Field(ge=1)
    title: Text
    detail: Text
    kind: Literal['lesson', 'review', 'assessment']
    prerequisite_ids: list[StableId] = Field(default_factory=list)
    unlock_after: list[StableId] = Field(default_factory=list)
    source_topic_ids: list[StableId] = Field(default_factory=list)
    instruction: Text
    greeting: Text
    theory: list[Annotated[TheoryText | TheoryDiagram, Field(discriminator='kind')]] = Field(min_length=1)
    knowledge_text: Text
    skills: list[RoadmapSkill] = Field(default_factory=list)
    lab_activities: list[RoadmapLabActivity] = Field(default_factory=list)
    exercises: list[RoadmapExercise] = Field(min_length=1, max_length=10)

    @model_validator(mode='after')
    def check_exercises(self):
        if self.kind != 'assessment' and len(self.exercises) > 7:
            raise ValueError('Only assessments may have more than seven exercises')
        if len({exercise.id for exercise in self.exercises}) != len(self.exercises):
            raise ValueError('Exercise IDs must be unique within an objective')
        skills = {skill.id for skill in self.skills}
        if self.skills and (len(skills) != len(self.skills) or any(
            not set(exercise.skill_ids) <= skills for exercise in self.exercises
        )):
            raise ValueError('Exercise skills must reference unique skills in the objective')
        return self


class RoadmapKnowledge(RoadmapData):
    general: Text
    source_topic_ids: list[StableId] = Field(min_length=1)
    source_snapshots: list[dict] = Field(min_length=1)
    related_models: list[RelatedModel] = Field(default_factory=list)
    objectives: list[RoadmapObjective] = Field(min_length=1)

    @model_validator(mode='after')
    def check_references(self):
        sources = set(self.source_topic_ids)
        snapshot_ids = [source.get('id') for source in self.source_snapshots]
        if snapshot_ids != self.source_topic_ids or len(sources) != len(snapshot_ids):
            raise ValueError('Source snapshots must match the ordered source IDs')
        model_ids = {model.id for model in self.related_models}
        previous = set()
        for order, objective in enumerate(self.objectives, 1):
            if objective.id in previous or objective.order != order:
                raise ValueError('Objective IDs must be unique and order contiguous')
            if not set(objective.prerequisite_ids + objective.unlock_after) <= previous:
                raise ValueError('Dependencies must reference earlier objectives')
            if not set(objective.source_topic_ids) <= sources:
                raise ValueError('Objective references an unlisted source')
            if any(activity.model_id not in model_ids for activity in objective.lab_activities):
                raise ValueError('Objective references an unlisted lab model')
            previous.add(objective.id)
        return self


class DraftRoadmap(RoadmapData):
    schema_version: Literal[1] = 1
    title: Text
    subject: Text
    grade: int | None = Field(default=None, ge=1, le=12)
    goal: Text
    knowledge_instruction: RoadmapKnowledge



class VerifiedRoadmap(DraftRoadmap):
    """A draft promoted after separate content and answer verification."""
