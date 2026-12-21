import { DatabaseSync, backup } from "node:sqlite";
import { mkdtempSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".local/backups", { recursive: true });
const path = mkdtempSync(".local/backups/restore-");
const main = new DatabaseSync(".local/trilhume.sqlite", { readOnly: true });
await backup(main, path + "/backup.sqlite");
const copy = new DatabaseSync(path + "/backup.sqlite", { readOnly: true });
await backup(copy, path + "/restored.sqlite");
const restore = new DatabaseSync(path + "/restored.sqlite");
assert.equal(
  restore.prepare("pragma integrity_check").get().integrity_check,
  "ok",
);
assert.deepEqual(restore.prepare("pragma foreign_key_check").all(), []);
for (const { name } of main
  .prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
  )
  .all()) {
  assert.match(name, /^\w+$/);
  const sql = "SELECT * FROM " + name + " ORDER BY rowid";
  assert.deepEqual(restore.prepare(sql).all(), main.prepare(sql).all(), name);
}
console.log("Restauração SQLite conferida linha a linha", path);
restore.close();
copy.close();
main.close();
