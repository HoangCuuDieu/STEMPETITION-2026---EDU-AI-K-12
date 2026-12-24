import type { InternalModelLink, KnowledgeEntry } from '../../types/assistant';
import type { Diagram } from '../assistant/QuizDiagram';

export type RoadmapNode =
  | string
  | { tag: string; attrs?: Record<string,string|null>; children?: RoadmapNode[] }
  | { widget: string }
  | { kind: 'rich_text'; text: string }
  | { kind: 'diagram'; figure: Diagram };

export interface RoadmapExercise {
  id: string;
  skill_ids: string[];
  topic: string;
  question: string;
  correct: string;
  explanation: string;
  followUp: string;
  illustration?: RoadmapNode[];
  figure?: Diagram;
  [field: string]: unknown;
}

export interface RoadmapObjective {
  id: string;
  legacy_key?: string;
  order: number;
  title: string;
  detail: string;
  kind: 'lesson'|'review'|'assessment';
  prerequisite_ids: string[];
  unlock_after: string[];
  source_topic_ids: string[];
  instruction: string;
  greeting: string;
  theory: RoadmapNode[];
  knowledge_text: string;
  skills?: {id:string; label:string}[];
  lab_activities?: {model_id:string; setup:string; observe:string; question:string}[];
  exercises: RoadmapExercise[];
}

export interface RoadmapTemplate {
  id: string;
  version: number;
  schema_version: number;
  title: string;
  subject: string;
  grade: number | null;
  goal: string;
  knowledge_instruction: {
    general: string;
    source_topic_ids: string[];
    source_snapshots?: KnowledgeEntry[];
    related_models: InternalModelLink[];
    objectives: RoadmapObjective[];
  };
  default_adaptive_instruction: {
    learning_preferences: string[];
    knowledge_to_improve: unknown[];
    knowledge_to_advance: unknown[];
  };
}

export interface PersonalRoadmapSummary {
  id: string;
  title: string;
  subject: string;
  goal: string;
  objective_count: number;
  completed_objective_ids: string[];
}

export interface PersonalRoadmap extends Omit<RoadmapTemplate, 'version' | 'default_adaptive_instruction'> {
  completed_objective_ids: string[];
}

export interface RoadmapGenerationInput {
  goal: string;
  subject: string | null;
  objective_count: number | null;
  preferences: string;
}
