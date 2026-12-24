import { readFileSync, writeFileSync } from 'node:fs';
import { KNOWLEDGE_BASE } from '../src/data/knowledgeBase';
import { CHEMISTRY_CATALOG } from '../src/data/chemistry/catalog100';
import { PHYSICS_CATALOG } from '../src/physics/catalog';
import { loadPhysicsGroup } from '../src/physics/loader';
import { MATH_SOLIDS } from '../src/utils/mathGeometry';

async function main() {
  const groupIds = [...new Set(PHYSICS_CATALOG.map(model => model.groupId))];
  const simulations = (await Promise.all(groupIds.map(loadPhysicsGroup))).flat();
  const specs = new Map(simulations.map(model => [model.id, model]));
  const models = [
    {
      id:'math-plane', domain:'math', label:'Toán học 2D',
      description:'Dựng và kéo điểm, đoạn thẳng, tam giác, hình vuông, đường tròn. Dùng để quan sát quan hệ hình học phẳng.',
    },
    ...MATH_SOLIDS.map(model => ({
      id:model.id, domain:'math', label:model.name + ' 3D',
      description:'Xoay mô hình để quan sát hình khối và quan hệ không gian.',
    })),
    ...PHYSICS_CATALOG.filter(model=>model.status==='implemented').map(model => {
      const spec = specs.get(model.id);
      if (!spec) throw new Error('Missing simulation: ' + model.id);
      return {
        id:model.id, domain:'physics', label:model.name, grades:model.suggestedGrades,
        description:spec.explanationVi, limits:spec.assumptionsAndLimits,
        parameters:spec.parameters.map(({key,label,unit,min,max,step,defaultValue})=>({key,label,unit,min,max,step,defaultValue})),
      };
    }),
    ...CHEMISTRY_CATALOG.filter(model=>model.validationStatus==='verified').map(model => ({
      id:model.id, domain:'chemistry', label:model.formula + ' (' + model.nameVi + ')',
      description:'Mô hình cấu trúc ' + model.structureType + '. Quan sát nguyên tử, liên kết và hình dạng.',
    })),
  ];
  const path = new URL('../backend/data/roadmap_catalog.json', import.meta.url);
  const catalog = {topics:KNOWLEDGE_BASE, models};
  if (process.argv.includes('--check')) {
    const current = JSON.parse(readFileSync(path, 'utf-8'));
    if (JSON.stringify(current) !== JSON.stringify(catalog)) {
      throw new Error('Roadmap catalogue is outdated. Run bun run roadmap:catalog and commit the export.');
    }
  } else {
    writeFileSync(path, JSON.stringify(catalog, null, 2) + '\n');
  }
  console.log(`Roadmap catalogue: ${catalog.topics.length} topics, ${models.length} models.`);
}

void main();
