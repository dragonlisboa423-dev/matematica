import registry from "../database/course/registry.json" with { type: "json" };
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
  for (const args of statements)
    run(
      "INSERT INTO editorial_topics(id,lesson,position,body,source) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      ...args,
    );
  run(
    "INSERT INTO topic_revisions(topic,revision,body,stage) SELECT id,1,body,'DRAFT' FROM editorial_topics WHERE true ON CONFLICT(topic,revision) DO NOTHING",
  );
  console.log(
    "Acervo:",
    statements.length,
    "tópicos;",
    items.size,
    "itens;",
    used.size,
    "imagens vinculadas de",
    assets.size,
  );
}
