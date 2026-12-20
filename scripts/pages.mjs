import { mkdirSync, writeFileSync } from "node:fs";
import course from "../database/editorial/curso_completo.json" with { type: "json" };
const dir = ".local/pages/aulas";
mkdirSync(dir, { recursive: true });
const modules = new Map();
const prompts = (items) => items.map(({ prompt }) => ({ prompt }));
for (const t of course.topics) {
  if (!modules.has(t.module))
    modules.set(t.module, {
      id: t.module,
      year: t.year,
      unit: t.unit,
      editorial: true,
      topics: [],
    });
  const module = modules.get(t.module);
  if (t.id !== module.id + "t" + (module.topics.length + 1)) throw Error(t.id);
  module.topics.push(t.title);
  const {
    title,
    year,
    unit,
    prerequisites,
    objectives,
    introduction,
    theory,
    definitions,
    properties,
    formulas,
    demonstrations,
    examples,
    applications,
    graphics,
    common_errors,
    strategies,
    summary,
    references,
  } = t;
  writeFileSync(
    dir + "/" + t.id + ".json",
    JSON.stringify({
      title,
      year,
      unit,
      prerequisites,
      objectives,
      introduction,
      theory,
      definitions,
      properties,
      formulas,
      demonstrations,
      examples,
      applications,
      graphics,
      common_errors,
      strategies,
      summary,
      references,
      exercises: prompts(t.exercises),
      assessment: prompts(t.assessment),
      progress: {},
    }),
  );
}
writeFileSync(dir + "/index.json", JSON.stringify([...modules.values()]));
writeFileSync(".local/pages/.nojekyll", "");
