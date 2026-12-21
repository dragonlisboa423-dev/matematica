import { loadEditorial } from "./editorial.mjs";
import { loadCourse } from "./course.mjs";
import { DatabaseSync } from "node:sqlite";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  statSync,
} from "node:fs";
import assert from "node:assert/strict";
import { nodes, paths } from "./data.mjs";
const index = new Map(nodes.map((n) => [n.id, n]));
assert.equal(index.size, nodes.length);
const done = new Set();
function validate(id, stack = []) {
  if (done.has(id)) return;
  const n = index.get(id);
  assert(n && n.title && n.type && n.difficulty && !stack.includes(id), id);
  assert.equal(id.slice(0, id.lastIndexOf("/")), n.parent);
  assert.match(id, /^(\/[a-z0-9-]+)+$/);
  for (const ref of n.related) assert(index.has(ref));
  for (const ref of [n.parent, ...n.requires].filter(Boolean))
    validate(ref, [...stack, id]);
  done.add(id);
}
nodes.forEach((n) => validate(n.id));
assert.equal(paths.length, 6);
paths.forEach((p) =>
  p.items.forEach((i) => assert(index.has(i.ref) || p.title === "PAS/UNB")),
);
mkdirSync(".local", { recursive: true });
const dryRun = process.argv.includes("--dry-run");
const db = new DatabaseSync(dryRun ? ":memory:" : ".local/trilhume.sqlite");
db.exec("PRAGMA foreign_keys=ON; BEGIN");
for (const f of readdirSync("database/migrations").sort())
  db.exec(readFileSync("database/migrations/" + f, "utf8"));
let sql = "";
function run(query, ...values) {
  db.prepare(query).run(...values);
  sql +=
    query.replace(/\?/g, () => {
      const v = values.shift();
      return v === null
        ? "NULL"
        : typeof v === "number"
          ? String(v)
          : "'" + v.replaceAll("'", "''") + "'";
    }) + ";\n";
}
for (const [i, n] of nodes.entries()) {
  run(
    "INSERT INTO curriculum_nodes(id,parent,title,slug,type,year,difficulty,classification,position) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,position=excluded.position,classification=excluded.classification,difficulty=excluded.difficulty",
    n.id,
    n.parent || null,
    n.title,
    n.id.split("/").pop(),
    n.type,
    n.year,
    n.difficulty,
    n.classification,
    i,
  );
  if (n.lesson)
    run(
      "INSERT OR IGNORE INTO materials(id,node,kind,title,body,status,access,position) VALUES(?,?,'Aula',?,?,'AWAITING_REVIEW','FREE',?)",
      "pilot-" + n.lesson,
      n.id,
      n.title,
      "/aula/" + n.lesson,
      i,
    );
}
for (const n of nodes)
  for (const kind of ["requires", "related"]) {
    run("DELETE FROM relationships WHERE src=? AND kind=?", n.id, kind);
    for (const ref of n[kind])
      run("INSERT INTO relationships VALUES(?,?,?)", n.id, ref, kind);
  }
for (const p of paths)
  run(
    "INSERT INTO paths(title,items) VALUES(?,?) ON CONFLICT(title) DO UPDATE SET items=excluded.items",
    p.title,
    JSON.stringify(p.items),
  );
loadEditorial(run, loadCourse(run).lessons);
assert.deepEqual(db.prepare("pragma foreign_key_check").all(), []);
assert.equal(db.prepare("pragma integrity_check").get().integrity_check, "ok");
if (dryRun) {
  db.exec(sql);
  assert.equal(
    db.prepare("SELECT count(*) n FROM topic_aliases").get().n,
    db.prepare("SELECT count(*) n FROM curriculum_topics").get().n,
  );
  assert.deepEqual(db.prepare("pragma foreign_key_check").all(), []);
  console.log(
    "Segunda importação isolada",
    db
      .prepare(
        "SELECT count(*) temas,count(distinct lesson) modulos FROM editorial_topics",
      )
      .get(),
  );
  db.exec("ROLLBACK");
  db.close();
  process.exit(0);
}
db.exec("COMMIT");
db.close();
writeFileSync(".local/seed.sql", sql);
let report =
  "# Cobertura editorial v1\n\nAno | Unidades | Conteúdos | Subconteúdos | Tópicos | Pilotos | Aulas planejadas | Complementares | BNCC confirmadas | Nós a verificar\n---|---|---|---|---|---|---|---|---|---\n";
for (const [i, y] of [6, 7, 8, 9, 1, 2, 3].entries()) {
  const all = nodes.filter((n) => n.year === y),
    count = (t) => all.filter((n) => n.type === t).length;
  assert.equal(count("unidade"), [5, 5, 5, 5, 10, 8, 7][i]);
  report +=
    [
      y + "º " + (y < 4 ? "EM" : "EF"),
      count("unidade"),
      count("conteúdo"),
      count("subconteúdo"),
      count("tópico"),
      all.filter((n) => n.lesson).length,
      0,
      all.filter(
        (n) => n.classification === "Complementar" && n.type === "conteúdo",
      ).length,
      0,
      all.length - 1,
    ].join(" | ") + "\n";
}
report +=
  "\nOs itens numerados são conteúdos e os marcadores são subconteúdos. Ainda sem quantificação de aulas futuras por tema. Em todos os anos faltam revisão, produção e confronto com a BNCC (portal MEC retornou 403). Quantidade de habilidades pendentes desconhecida. Distribuição do EM editorial. PAS aguarda matrizes, edições e fontes. Vínculos das demais trilhas são sugestões de estudo.\n";
writeFileSync("docs/curriculum.md", report);
console.log(report, nodes.length, statSync(".local/trilhume.sqlite").size);
