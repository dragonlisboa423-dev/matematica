import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { z } from "zod";
import registry from "../database/course/registry.json" with { type: "json" };

export function thirdYear(extended = true) {
  const file = ".local/private/terceiro.txt";
  if (!existsSync(file)) return [];
  const seen = new Set(),
    questions = new Set();
  const records = readFileSync(file, "utf8")
    .trim()
    .split(/\r?\n/)
    .map((row) => {
      const [
        id,
        theory,
        prompt,
        solution,
        question,
        answer,
        hint,
        explanation,
      ] = z.array(z.string().trim().min(1)).length(8).parse(row.split("|"));
      const ref = registry.find((t) => t.id === id);
      assert(
        ref && id.startsWith("3-") && !seen.has(id) && !questions.has(question),
        id,
      );
      assert.match(answer, /^-?\d+(?:\.\d+|\/[1-9]\d*)?$/);
      seen.add(id);
      questions.add(question);
      return {
        ...ref,
        year: 3,
        revision: 1,
        status: "draft",
        introductory: true,
        theory,
        prerequisites: [],
        graphics: [],
        examples: [{ id: id + "-ex1", prompt, solution }],
        exercises: [
          {
            id: id + "-pr1",
            type: "numérico",
            difficulty: "Aplicação",
            skill: ref.title,
            prompt: question,
            answer,
            solution: explanation,
            hints: [hint],
          },
        ],
        assessment: [],
      };
    });
  assert.deepEqual(
    seen,
    new Set(registry.filter((r) => r.id.startsWith("3-")).map((r) => r.id)),
  );
  return extended ? records.map(expand) : records;
}

const text = z.string().trim().min(1);
const list = z.array(text).nonempty();
const chapter = z.strictObject({
  introduction: text,
  theory: text,
  objectives: list,
  prerequisites: list,
  definitions: list,
  properties: list,
  formulas: list,
  demonstrations: list,
  applications: list,
  common_errors: list,
  strategies: list,
  summary: text,
  recovery: text,
  flashcards: z.array(z.tuple([text, text])).nonempty(),
  graphics: z
    .array(z.object({ type: z.literal("text"), content: text, alt: text }))
    .nonempty(),
  examples: z.array(z.tuple([text, text])).min(2),
});
function expand(base) {
  const root = ".local/private/" + base.id + "/";
  if (!existsSync(root + "aula.json")) return base;
  const parts = chapter.parse(
    JSON.parse(readFileSync(root + "aula.json", "utf8")),
  );
  for (const id of parts.prerequisites)
    assert(id !== base.id && registry.some((r) => r.id === id));
  const questions = readFileSync(root + "pratica.txt", "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line, i) => {
      const [skill, prompt, answer, hint, solution] = z
        .array(text)
        .length(5)
        .parse(line.split("|"));
      assert.match(answer, /^-?\d+(?:\.\d+|\/[1-9]\d*)?$/);
      return {
        id: base.id + "-pr" + (i + 2),
        type: "numérico",
        skill,
        prompt,
        answer,
        hints: [hint],
        solution,
      };
    });
  const items = [...base.exercises, ...questions].map((q, i) => ({
    ...q,
    difficulty:
      i < 10
        ? "Fundamental"
        : i < 22
          ? "Aplicação"
          : i < 32
            ? "Intermediário"
            : i < 38
              ? "Avançado"
              : "Desafio",
  }));
  assert.equal(items.length, 40);
  assert.equal(
    new Set(
      items.map((q) =>
        q.prompt.normalize("NFKC").toLowerCase().replace(/\d+/g, "#"),
      ),
    ).size,
    40,
  );
  return {
    ...base,
    ...parts,
    revision: 2,
    introductory: false,
    examples: [
      ...base.examples,
      ...parts.examples.map(([prompt, solution], i) => ({
        id: base.id + "-ex" + (i + 2),
        prompt,
        solution,
      })),
    ],
    exercises: items.slice(0, 35),
    assessment: items.slice(35),
  };
}
