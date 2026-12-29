import { KNOWLEDGE_BASE } from '../data/knowledgeBase';
import { PHYSICS_CATALOG } from '../physics/catalog';
import { PERIODIC_CATALOG } from '../data/chemistry/periodicLinks';
import { MATH_SOLIDS } from '../utils/mathGeometry';
import type { InternalModelLink, KnowledgeEntry } from '../types/assistant';

const modelLinks: InternalModelLink[] = [
  { domain: 'math', id: 'math-plane', label: 'Toán học 2D – Dựng hình trên mặt phẳng (điểm, đoạn thẳng, tam giác, hình tròn, hình vuông)' },
  ...MATH_SOLIDS.map(model => ({ domain: 'math' as const, id: model.id, label: model.name + ' 3D' })),
  ...PHYSICS_CATALOG.map(model => ({ domain: 'physics' as const, id: model.id, label: model.name })),
  ...PERIODIC_CATALOG.map(model => ({ domain: 'chemistry' as const, id: model.id, label: 'Nguyên tử ' + model.symbol + ' · ' + model.name })),
];
const lessons = new Map(KNOWLEDGE_BASE.map(lesson => [lesson.id, lesson]));
const models = new Map(modelLinks.map(model => [model.id, model]));
const referencePattern = /\[\[resource:([a-z0-9-]+)\]\]/gi;

export const RESOURCE_CATALOG = [
  'Kho kiến thức:',
  ...KNOWLEDGE_BASE.map(lesson => `${lesson.id} | ${lesson.subject} · ${lesson.grade} | ${lesson.title}`),
  'Phòng thí nghiệm:',
  ...modelLinks.map(model => `${model.id} | ${model.domain} | ${model.label}`),
].join('\n');

export function readAssistantResources(content: string) {
  const knowledge: KnowledgeEntry[] = [];
  const relatedModels: InternalModelLink[] = [];
  const ids = [...new Set(Array.from(content.matchAll(referencePattern), match => match[1].toLowerCase()))];
  for (const id of ids) {
    const lesson = lessons.get(id);
    const model = models.get(id);
    if (lesson) knowledge.push(lesson);
    if (model) relatedModels.push(model);
  }
  // Older replies and rewritten answers may mention exact catalogue titles without a marker.
  const normalized = content.toLocaleLowerCase('vi');
  if (knowledge.length === 0) {
    knowledge.push(...KNOWLEDGE_BASE.filter(lesson => normalized.includes(lesson.title.toLocaleLowerCase('vi'))));
  }
  if (relatedModels.length === 0) {
    relatedModels.push(...modelLinks.filter(model => model.label.length > 8 && normalized.includes(model.label.toLocaleLowerCase('vi'))));
  }
  return { text: content.replace(referencePattern, '').trim(), relatedKnowledge: knowledge.slice(0, 4), relatedModels: relatedModels.slice(0, 4) };
}
