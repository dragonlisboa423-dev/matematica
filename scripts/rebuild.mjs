import { corrections } from "./editorial.mjs";
import models from "../src/features/models.json" with { type: "json" };
import { thirdYear } from "./third.mjs";
import { evidence } from "./evidence.mjs";
import {
  readFileSync,
  readdirSync,
  existsSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { nodes } from "./data.mjs";
import registry from "../database/course/registry.json" with { type: "json" };
import source from "../database/editorial/curso_completo.json" with { type: "json" };
import inventory from "../docs/content-manifest.json" with { type: "json" };
const mode = process.argv[2] || "curriculum";
const hash = (s) => createHash("sha256").update(s).digest("hex");
const file = (p) => readFileSync(p, "utf8");
const directory = ".local/qa";
mkdirSync(directory, { recursive: true });
const expected = new Map(inventory.manifest.map((x) => [x.id, x]));
const drafts = new Map(source.topics.map((t) => [t.id, t]));
const compact = (s) =>
  s.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
const additions = new Map(thirdYear().map((t) => [t.id, t]));
const modelById = new Map([["6-1t1", "grouping"]]);
for (const [name, ids] of Object.entries(models))
  for (const id of ids) {
    assert(expected.has(id) && !modelById.has(id), id);
    modelById.set(id, name);
  }
const corrected = new Map(corrections().map((t) => [t.id, t]));
const privateFiles = [];
const rows = registry.map((r) => {
  const match = expected.get(r.id);
  assert.deepEqual(
    [r.module, r.title, r.url],
    [match.module, match.title, match.url],
  );
  const p = ".local/private/" + r.id + "/topic.json";
  const old = drafts.get(r.id);
  const fresh = existsSync(p) ? JSON.parse(file(p)) : null;
  if (fresh) privateFiles.push(fresh);
  const body = fresh || corrected.get(r.id) || old || additions.get(r.id);
  const proof = evidence(fresh);
  const qs = body ? [...body.exercises, ...body.assessment] : [];
  const keys = qs.map((q) => compact(q.prompt));
  const signatures = new Set(keys.map((k) => k.replace(/\d+/g, "#")));
  return {
    id: r.id,
    year: match.year,
    stage: corrected.has(r.id)
      ? "CORRECTED_DRAFT"
      : fresh
        ? "PRIVATE_DRAFT"
        : old
          ? "LEGACY_DRAFT"
          : body
            ? body.introductory
              ? "INTRODUCTION"
              : "EXPANDED_DRAFT"
            : "MODULE_ONLY",
    practice: body?.exercises.length || 0,
    exam: body?.assessment.length || 0,
    distinct: new Set(keys).size,
    normalized: signatures.size,
    examples: body?.examples.length || 0,
    visualization: body ? (modelById.get(r.id) ?? null) : null,
    levelTargets: [10, 12, 10, 6, 2].every(
      (n, i) =>
        qs.filter(
          (q) =>
            q.difficulty ===
            [
              "Fundamental",
              "Aplicação",
              "Intermediário",
              "Avançado",
              "Desafio",
            ][i],
        ).length === n,
    ),
    checksum: body ? hash(JSON.stringify(body)) : null,
    official: proof.official ? "DOCUMENTED" : "UNVERIFIED",
    externalResources: proof.links ? "DOCUMENTED" : "UNVERIFIED",
    reviewed: false,
    published: false,
  };
});
assert.equal(new Set(registry.map((r) => r.url)).size, registry.length);
assert.equal(new Set(registry.map((r) => r.id)).size, expected.size);
assert.deepEqual(
  inventory.baseline.map((n) => n.id),
  nodes.map((n) => n.id),
);
const matches = nodes.map((n) => ({
  id: n.id,
  candidates: inventory.manifest
    .filter((m) => m.year === n.year && compact(m.title) === compact(n.title))
    .map((m) => m.id),
}));
const report = {
  baseline: nodes.length,
  topics: rows.length,
  originalDrafts: drafts.size,
  privateDrafts: privateFiles.length,
  correctedDrafts: corrected.size,
  moduleOnly: rows.filter((r) => !r.checksum).length,
  interactiveRenderer: rows.filter((r) => r.visualization).length,
  practice: rows.reduce((s, r) => s + r.practice, 0),
  assessment: rows.reduce((s, r) => s + r.exam, 0),
  examples: rows.reduce((s, r) => s + r.examples, 0),
  expanded: rows.filter((r) => r.stage === "EXPANDED_DRAFT").length,
  levelTargets: rows.filter((r) => r.levelTargets).length,
  introductions: rows.filter((r) => r.stage === "INTRODUCTION").length,
  topicSpecificVisualsValidated: 0,
  repeatedPrompts: rows.reduce(
    (n, r) => n + r.practice + r.exam - r.distinct,
    0,
  ),
  repeatedAfterMaskingNumbers: rows.reduce(
    (n, r) => n + r.practice + r.exam - r.normalized,
    0,
  ),
  legacyCandidates: [
    matches.filter((m) => !m.candidates.length).length,
    matches.filter((m) => m.candidates.length === 1).length,
    matches.filter((m) => m.candidates.length > 1).length,
  ],
};
console.log(report);
writeFileSync(
  directory + "/quality.json",
  JSON.stringify({ report, rows, matches }, null, 2),
);
if (mode === "curriculum" && process.argv[3]) {
  const input = process.argv[3];
  const snapshot = JSON.parse(file(input + "/inventario_preservar.json"));
  assert.deepEqual(snapshot.baseline, inventory.baseline);
  assert.deepEqual(snapshot.manifest, inventory.manifest);
  const csv = file(input + "/fila_producao_362.csv")
    .trim()
    .split(/\r?\n/)
    .slice(1);
  assert.deepEqual(
    csv.map((line) => {
      const [id, , , module, title, url] = line.slice(1, -1).split('","');
      return { id, module, title, url };
    }),
    registry,
  );
  console.log("Inventário e fila conferidos integralmente");
}
if (mode === "math" || mode === "links") {
  assert(privateFiles.length, "Acervo privado ausente");
  if (mode === "math" && additions.size)
    execFileSync(process.execPath, [".local/private/check-third.mjs"], {
      stdio: "inherit",
    });
  for (const t of privateFiles) {
    const root = ".local/private/" + t.id + "/";
    if (mode === "math")
      execFileSync(process.execPath, [root + "check.mjs"], {
        stdio: "inherit",
      });
    else
      for (const r of t.resources) {
        assert.match(r.name, /^[a-z0-9-]+\.(txt|mp4)$/);
        const path = root + r.name;
        if (r.kind === "video") {
          const duration = +execFileSync("ffprobe", [
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "csv=p=0",
            path,
          ]);
          assert(Math.abs(duration - r.seconds) < 0.1 && r.transcript.length);
          execFileSync("ffmpeg", [
            "-v",
            "error",
            "-xerror",
            "-i",
            path,
            "-f",
            "null",
            "-",
          ]);
        } else assert(file(path).trim().length > 100);
        console.log(t.id, r.name, "local OK");
      }
  }
  if (mode === "links") {
    const sourcesMissing = rows.filter((row) => row.official === "UNVERIFIED");
    const resourcesMissing = rows.filter(
      (row) => row.externalResources === "UNVERIFIED",
    );
    console.log(
      "Fontes oficiais pendentes:",
      sourcesMissing.length,
      "/",
      rows.length,
    );
    console.log(
      "Curadoria de recursos pendente:",
      resourcesMissing.length,
      "/",
      rows.length,
    );
    if (sourcesMissing.length || resourcesMissing.length) {
      console.error("UNVERIFIED · curadoria e fontes oficiais ainda pendentes");
      process.exitCode = 1;
    }
  }
}
if (mode === "security") {
  const markers = [...privateFiles, ...source.topics, ...additions.values()]
    .flatMap((t) => [t.theory.slice(0, 95), t.exercises[0].id])
    .filter((v) => v.length > 7);
  for (const base of ["public", "dist", ".local/pages"]) {
    const files = readdirSync(base, {
      recursive: true,
      withFileTypes: true,
    }).filter((e) => e.isFile());
    for (const e of files) {
      const name = (e.parentPath + "/" + e.name).slice(base.length + 1);
      assert(
        !/^(acervo|database|\.local)\/|^aulas\/(?!index\.json$)|\.(mp4|sql|sqlite|map)$/.test(
          name,
        ),
        name,
      );
      if (!/\.(js|html|json|txt)$/.test(name)) continue;
      const s = file(base + "/" + name);
      assert(
        !/BEGIN (?:RSA )?PRIVATE KEY|ASAAS_API_KEY|ASAAS_WEBHOOK_TOKEN|TRILHUME_OWNER_UID/.test(
          s,
        ),
        name,
      );
      assert(!markers.some((m) => s.includes(m)), name);
    }
    console.log(base, files.length, "arquivos inspecionados");
  }
}
if (mode === "release") {
  const checkpoint = JSON.parse(file("docs/REBUILD_PROGRESS.json"));
  const pending = rows.filter(
    (r) =>
      r.official === "UNVERIFIED" ||
      r.externalResources === "UNVERIFIED" ||
      !r.levelTargets ||
      !r.visualization ||
      r.normalized !== 40 ||
      r.practice !== 35 ||
      r.exam !== 5 ||
      checkpoint.approvedChecksums?.[r.id] !== r.checksum,
  );
  const missing = [
    "legal",
    "ownerMFA",
    "privateStorage",
    "asaasSandbox",
    "stagingRestore",
    "load",
    "accessibility",
  ].filter(
    (k) =>
      !checkpoint.acceptance?.[k]?.approved ||
      !checkpoint.acceptance[k].evidence,
  );
  if (pending.length || missing.length) {
    console.error(
      "NO-GO · tópicos pendentes",
      pending.length,
      "de",
      rows.length,
      "· evidências ausentes",
      missing.join(", "),
    );
    process.exitCode = 1;
  } else
    console.log(
      "Evidências registradas. Ainda é necessária a autorização da responsável para publicar.",
    );
}
