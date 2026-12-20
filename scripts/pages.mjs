// The previous static export is preserved in commit a802a2f.
// Static builds are restricted to catalogue metadata.
import { mkdirSync, writeFileSync } from "node:fs";
import registry from "../database/course/registry.json" with { type: "json" };
mkdirSync(".local/pages/aulas", { recursive: true });
const modules = new Map();
for (const entry of registry) {
  if (!modules.has(entry.module))
    modules.set(entry.module, {
      id: entry.module,
      year: Number(entry.module.split("-")[0]),
      topics: [],
    });
  modules.get(entry.module).topics.push(entry.title);
}
writeFileSync(
  ".local/pages/aulas/index.json",
  JSON.stringify([...modules.values()]),
);
writeFileSync(".local/pages/.nojekyll", "");
