import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".local/backups", { recursive: true, mode: 0o700 });
const name = ".local/backups/catalog-" + Date.now() + ".sqlite";
const db = new DatabaseSync(".local/trilhume.sqlite", { readOnly: true });
await backup(db, name);
const copy = new DatabaseSync(name, { readOnly: true });
assert.equal(
  copy.prepare("pragma integrity_check").get().integrity_check,
  "ok",
);
assert.deepEqual(copy.prepare("pragma foreign_key_check").all(), []);
for (const table of ["course_items", "course_lessons", "curriculum_nodes"]) {
  const q = "select count(*) n from " + table;
  assert.equal(db.prepare(q).get().n, copy.prepare(q).get().n);
}
copy.close();
db.close();
console.log("Cópia local verificada", name);
