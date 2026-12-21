import { thirdYear } from "./third.mjs";
import { evidence } from "./evidence.mjs";
import registry from "../database/course/registry.json" with { type: "json" };
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { z } from "zod";
import exportData from "../database/editorial/curso_completo.json" with { type: "json" };
import manifest from "../database/editorial/manifest.json" with { type: "json" };
import images from "../database/editorial/imagens-manifest.json" with { type: "json" };

const text = z.string().trim().min(1);
const item = z
  .object({
    id: text,
    prompt: text,
    answer: text,
    solution: text,
    type: z.enum(["numérico", "resposta aberta", "resposta discursiva"]),
    difficulty: text,
    rubric: z.array(text).nonempty().optional(),
  })
  .passthrough();
const graphic = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), content: text, alt: text }),
  z
    .object({ type: z.literal("image"), src: text, alt: text, caption: text })
    .passthrough(),
]);
const topic = z
  .object({
    id: text,
    title: text,
    module: text,
    year: z.int(),
    unit: text,
    prerequisites: z.array(text),
    curriculum: z.object({}).passthrough(),
    validation: z.object({}).passthrough(),
    status: z.literal("draft").optional(),
    introduction: text,
    theory: text,
    summary: text,
    objectives: z.array(text),
    definitions: z.array(text),
    properties: z.array(text),
    formulas: z.array(text),
    demonstrations: z.array(text),
    applications: z.array(text),
    common_errors: z.array(text),
    strategies: z.array(text),
    references: z.array(text),
    graphics: z.array(graphic),
    exercises: z.array(item).length(40),
    examples: z.array(item).length(5),
    assessment: z.array(item).length(8),
  })
  .passthrough();

export function loadEditorial(run, lessons) {
  const version = "trilhume-editorial-draft-1";
  assert.equal(exportData.schema_version, version);
  const expected = lessons
    .filter((l) => l.year !== 3)
    .flatMap((l) =>
      l.topics.map((title, index) => ({
        id: l.id + "t" + (index + 1),
        l,
        title,
        position: index + 1,
      })),
    );
  const index = new Map(expected.map((t) => [t.id, t]));
  const inventory = new Map(manifest.topics.map((t) => [t.id, t]));
  const assets = new Map(Object.values(images).map((i) => [i.file, i]));
  assert.equal(expected.length, 303);
  assert.equal(inventory.size, 303);
  assert.equal(assets.size, 57);
  for (const [path, image] of assets) {
    assert.match(path, /^imagens\/[\p{L}\d_-]+\.png$/u);
    assert(image.alt && image.caption, path);
    const png = readFileSync("database/editorial/images/" + path.slice(8));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", path);
  }
  const items = new Set();
  const used = new Set();
  const statements = [];
  for (const raw of exportData.topics) {
    const parsed = topic.safeParse(raw);
    if (!parsed.success)
      throw Error(raw.id + ": " + JSON.stringify(parsed.error.issues));
    const t = parsed.data;
    const match = index.get(t.id);
    const entry = inventory.get(t.id);
    assert(match && entry, t.id);
    assert.deepEqual(
      [t.module, t.year, t.title],
      [match.l.id, match.l.year, match.title],
      t.id,
    );
    assert.deepEqual(
      [entry.module, entry.year, entry.title],
      [t.module, t.year, t.title],
      t.id,
    );
    assert.deepEqual(
      t.graphics.flatMap((g) => (g.type === "image" ? [g.src] : [])),
      entry.images,
      t.id,
    );
    for (const g of t.graphics)
      if (g.type === "image") {
        assert(assets.has(g.src), g.src);
        used.add(g.src);
      }
    for (const question of [...t.exercises, ...t.examples, ...t.assessment]) {
      assert(
        question.id.startsWith(t.id + "-") && !items.has(question.id),
        question.id,
      );
      if (question.type === "resposta discursiva")
        assert(question.rubric?.length, question.id);
      items.add(question.id);
    }
    index.delete(t.id);
    statements.push([
      t.id,
      t.module,
      match.position,
      JSON.stringify(t),
      version,
    ]);
  }
  assert.equal(index.size, 0);
  assert.equal(items.size, 16059);
  for (const entry of registry) {
    const position = Number(
      new URL(entry.url, "https://trilhume.local").searchParams.get("topico"),
    );
    run(
      "INSERT INTO curriculum_topics VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING",
      entry.id,
      entry.module,
      entry.title,
      position,
    );
    run(
      "INSERT INTO topic_aliases VALUES(?,?) ON CONFLICT(url) DO NOTHING",
      entry.url,
      entry.id,
    );
  }
  for (const path of used) {
    const name = path.slice(8);
    const data = readFileSync("database/editorial/images/" + name).toString(
      "base64",
    );
    for (let offset = 0; offset < data.length; offset += 48000)
      run(
        "INSERT INTO topic_assets VALUES(?,?,?) ON CONFLICT(name,part) DO NOTHING",
        name,
        offset / 48000,
        data.slice(offset, offset + 48000),
      );
  }
  const additions = thirdYear(false);
  for (const t of additions)
    statements.push([
      t.id,
      t.module,
      Number(t.id.split("t")[1]),
      JSON.stringify(t),
      "terceiro-introducao-v1",
    ]);
  for (const args of statements)
    run(
      "INSERT INTO editorial_topics(id,lesson,position,body,source) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      ...args,
    );
  run(
    "INSERT INTO topic_revisions(topic,revision,body,stage) SELECT id,1,body,'DRAFT' FROM editorial_topics WHERE true ON CONFLICT(topic,revision) DO NOTHING",
  );
  for (const t of [
    ...thirdYear().filter((t) => t.revision > 1),
    ...corrections(),
  ])
    run(
      "INSERT INTO topic_revisions(topic,revision,body,stage) VALUES(?,?,?,'DRAFT') ON CONFLICT(topic,revision) DO NOTHING",
      t.id,
      t.revision,
      JSON.stringify(t),
    );
  loadPrivate(run, lessons, assets);
  console.log(
    "Acervo:",
    statements.length,
    "tópicos;",
    items.size + additions.length * 2,
    "itens incluindo exemplos na revisão 1, antes das substituições;",
    used.size,
    "imagens vinculadas de",
    assets.size,
  );
}

const questionV2 = item.extend({
  skill: text,
  domain: text,
  unit: text,
  feedback: text,
  hints: z.array(text).min(2),
  rubric: z.array(text).nonempty(),
});
const topicV2 = topic.extend({
  revision: z.int().min(2),
  minutes: z.int().positive(),
  difficulty: text,
  recovery: text,
  flashcards: z.array(z.tuple([text, text])).nonempty(),
  examples: z
    .array(z.object({ id: text, prompt: text, solution: text, answer: text }))
    .min(3),
  exercises: z.array(questionV2).length(35),
  assessment: z.array(questionV2).length(5),
  resources: z
    .array(
      z.object({
        kind: z.enum(["video", "material"]),
        title: text,
        name: text.regex(/^[a-z0-9-]+\.(mp4|txt)$/),
        transcript: z.array(text).nonempty().optional(),
        seconds: z.int().positive().optional(),
        creator: text,
        license: text,
        topic: text,
        status: z.literal("VERIFIED"),
      }),
    )
    .min(5),
});
export function loadPrivate(run, lessons, assets) {
  const ids = new Set(),
    prompts = new Set();
  for (const ref of registry) {
    const base = ".local/private/" + ref.id + "/";
    if (!existsSync(base + "topic.json")) continue;
    const t = topicV2.parse(
      JSON.parse(readFileSync(base + "topic.json", "utf8")),
    );
    const proof = evidence(t);
    if (t.validation.status === "AUTO_VALIDATED") {
      assert(
        proof.links && proof.official,
        "Sem evidências externas para " + t.id,
      );
      for (const key of [
        "objectives",
        "definitions",
        "properties",
        "formulas",
        "demonstrations",
        "applications",
        "common_errors",
        "strategies",
        "references",
        "graphics",
      ])
        assert(t[key].length, t.id + " " + key);
    }
    const lesson = lessons.find((l) => l.id === ref.module);
    assert.deepEqual(
      [t.id, t.module, t.year, t.title],
      [ref.id, ref.module, lesson.year, ref.title],
    );
    const questions = [...t.exercises, ...t.assessment];
    for (const [i, q] of questions.entries()) {
      const key = q.prompt
        .normalize("NFKC")
        .replace(/\d+/g, "#")
        .replace(/\s+/g, " ")
        .toLowerCase();
      assert(
        !prompts.has(key) && !ids.has(q.id) && q.id.startsWith(t.id + "-"),
        q.id,
      );
      prompts.add(key);
      ids.add(q.id);
      assert.equal(
        q.difficulty,
        ["Básico", "Intermediário", "Avançado", "Contextualizado", "Avaliação"][
          i < 30 ? Math.floor(i / 10) : i < 35 ? 3 : 4
        ],
      );
    }
    for (const g of t.graphics)
      if (g.type === "image") assert(assets.has(g.src));
    assert.equal(
      new Set(t.resources.map((r) => r.name)).size,
      t.resources.length,
    );
    assert(
      t.resources.filter((r) => r.kind === "video").length >= 3 &&
        t.resources.filter((r) => r.kind === "material").length >= 2,
    );
    for (const r of t.resources) {
      assert.equal(r.topic, t.id);
      const data = readFileSync(base + r.name);
      if (r.kind === "video")
        assert(
          r.name.endsWith(".mp4") &&
            data.toString("ascii", 4, 8) === "ftyp" &&
            r.transcript?.length &&
            r.seconds,
        );
      else
        assert(
          r.name.endsWith(".txt") &&
            new TextDecoder("utf8", { fatal: true }).decode(data).trim()
              .length > 100,
        );
      const b64 = data.toString("base64");
      for (let n = 0; n < b64.length; n += 48000)
        run(
          "INSERT INTO topic_assets VALUES(?,?,?) ON CONFLICT(name,part) DO NOTHING",
          t.id + "/" + t.revision + "/" + r.name,
          n / 48000,
          b64.slice(n, n + 48000),
        );
    }
    const body = JSON.stringify(t);
    run(
      "INSERT INTO editorial_topics(id,lesson,position,body,source) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      t.id,
      t.module,
      Number(t.id.split("t")[1]),
      body,
      "private",
    );
    run(
      "INSERT INTO topic_revisions(topic,revision,body,stage) SELECT ?,?,?,'DRAFT' WHERE NOT EXISTS(SELECT 1 FROM topic_revisions WHERE topic=? AND revision>=?)",
      t.id,
      t.revision,
      body,
      t.id,
      t.revision,
    );
  }
  return ids.size;
}

// Correções privadas criam novas revisões de rascunho. O original continua consultável.
export function corrections() {
  const file = ".local/private/erratas.json";
  if (!existsSync(file)) return [];
  const entries = z
    .array(
      z.strictObject({
        topic: text,
        revision: z.int().min(2),
        item: text,
        replacement: z.strictObject({
          prompt: text,
          answer: text,
          solution: text,
          skill: text,
          hints: z.array(text).nonempty(),
          difficulty: text,
          type: z.literal("numérico"),
        }),
      }),
    )
    .parse(JSON.parse(readFileSync(file, "utf8")));
  const revised = new Map();
  for (const e of entries) {
    const original = exportData.topics.find((t) => t.id === e.topic);
    assert(original);
    const body = revised.get(e.topic) ?? {
      ...structuredClone(original),
      revision: e.revision,
    };
    assert.equal(body.revision, e.revision);
    const q = [...body.exercises, ...body.assessment].find(
      (q) => q.id === e.item,
    );
    assert(q && e.item.startsWith(body.id + "-"));
    Object.assign(q, e.replacement);
    revised.set(e.topic, topic.parse(body));
  }
  return Array.from(revised.values());
}
