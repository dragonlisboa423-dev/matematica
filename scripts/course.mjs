import registry from "../database/course/registry.json" with { type: "json" };
import positionalSections from "../database/course/position.json" with { type: "json" };
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import katex from "katex";
import targets from "../database/course/targets.json" with { type: "json" };
import { nodes } from "./data.mjs";
export function loadCourse(run) {
  const units = [],
    lessons = [],
    items = [];
  const text = new Set();
  const reviews = new Map(
    readFileSync("database/course/review.txt", "utf8")
      .trim()
      .split(/\r?\n/)
      .map((line) => {
        const [key, objective, summary] = line.split("|");
        return [key, { objective, summary }];
      }),
  );
  for (const year of [6, 7, 8, 9, 1, 2, 3]) {
    let start = 0,
      position = 0,
      l;
    const lines = readFileSync("database/course/" + year + ".txt", "utf8")
      .trim()
      .split(/\r?\n/);
    if (year === 6)
      lines.splice(
        4,
        0,
        ...readFileSync("database/course/6-1-extra.txt", "utf8")
          .trim()
          .split(/\r?\n/),
      );
    for (const line of lines) {
      const parts = line.replaceAll("\\\\", "\\").split("|");
      if (line.startsWith("@")) {
        assert.equal(parts.length, 8);
        const [
          last,
          unit,
          title,
          prerequisite,
          formula,
          theory,
          example,
          mistake,
        ] = parts;
        const end = Number(last.slice(1)),
          topics = targets[year].slice(start, end);
        assert(topics.length > 0 && end <= targets[year].length);
        assert(
          !prerequisite || lessons.some((v) => v.id === prerequisite),
          title,
        );
        katex.renderToString(formula, { throwOnError: true, strict: "error" });
        let u = units.find((v) => v.year === year && v.title === unit);
        if (!u) {
          u = { id: year + "u" + (units.length + 1), title: unit, year };
          units.push(u);
          run(
            "INSERT INTO course_units VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title",
            u.id,
            year,
            unit,
            units.length,
          );
        }
        const id = year + "-" + ++position;
        const level =
          unit === "Aprofundamento" || unit === "Complexos"
            ? "Avançado"
            : year > 5
              ? "Básico"
              : "Intermediário";
        assert(reviews.get(id)?.objective && reviews.get(id)?.summary, id);
        l = {
          ...reviews.get(id),
          id,
          year,
          unit,
          title,
          prerequisite,
          formula,
          theory,
          example,
          mistake,
          topics,
          level,
          minutes: Math.ceil((theory + example + mistake).length / 500) + 10,
        };
        if (id === "6-1") {
          l.sections = positionalSections;
          l.minutes = 30;
        }
        lessons.push(l);
        run(
          "INSERT INTO course_lessons(id,unit,topics,body,revision) VALUES(?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET body=excluded.body,topics=excluded.topics,unit=excluded.unit WHERE course_lessons.revision=excluded.revision",
          id,
          u.id,
          JSON.stringify(topics),
          JSON.stringify(l),
        );
        run(
          "INSERT OR IGNORE INTO course_items VALUES(?,?,'generator',?)",
          id + "-g",
          id,
          JSON.stringify({
            generator: id,
            version: 1,
            seedMin: 0,
            seedMax: 342,
          }),
        );
        start = end;
      } else {
        assert.equal(parts.length, 3);
        const [prompt, raw, solution] = parts,
          answer = Number(raw);
        assert(
          raw &&
            Number.isFinite(answer) &&
            solution &&
            prompt &&
            !text.has(prompt),
          line,
        );
        text.add(prompt);
        const id =
          l.id + "-" + (items.filter((v) => v.lesson === l.id).length + 1);
        const slot = Number(id.split("-").pop());
        const difficulty =
          l.id === "6-1"
            ? slot <= 10
              ? "Básico"
              : slot <= 20
                ? "Intermediário"
                : slot <= 30
                  ? "Avançado"
                  : slot <= 35
                    ? "Cotidiano"
                    : "Desafio"
            : l.level;
        const item = {
          id,
          lesson: l.id,
          prompt,
          answer,
          solution,
          year,
          skill: l.title,
          subject: l.unit,
          difficulty,
          prerequisite: l.prerequisite,
          hints: [l.mistake, l.theory],
          estimatedSeconds: difficulty === "Básico" ? 90 : 180,
          origin: "Trilhume • autoral",
          license: "Direitos reservados",
        };
        items.push(item);
        run(
          "INSERT INTO course_items VALUES(?,?,'numeric',?) ON CONFLICT(id) DO UPDATE SET body=excluded.body WHERE (SELECT revision FROM course_lessons WHERE id=excluded.lesson)=1",
          id,
          l.id,
          JSON.stringify(item),
        );
      }
    }
    assert.equal(start, targets[year].length);
  }
  const baseline = nodes.map((n) => ({
    id: n.id,
    title: n.title,
    year: n.year,
    parent: n.parent,
    status: n.lesson ? "PILOT" : "PLANNED",
    leaf: !nodes.some((v) => v.parent === n.id),
    repeatedTitle: nodes.filter((v) => v.title === n.title).length > 1,
  }));
  const manifest = lessons.flatMap((l) =>
    l.topics.map((title, i) => ({
      id: l.id + "t" + (i + 1),
      title,
      year: l.year,
      module: l.id,
      unit: l.unit,
      prerequisite: l.prerequisite,
      url: "/curso/" + l.id + "?topico=" + (i + 1),
      status: "IN_PROGRESS",
      reviewed: false,
      complete: false,
    })),
  );
  const live = new Map(manifest.map((t) => [t.id, t]));
  assert.equal(live.size, manifest.length);
  const registered = new Set(registry.map((t) => t.id));
  assert.equal(registered.size, registry.length);
  for (const { id, title, module, url } of registry) {
    const actual = live.get(id);
    assert.deepEqual(
      [actual?.title, actual?.module, actual?.url],
      [title, module, url],
      "Alteração de identidade sem migração: " + id,
    );
  }
  for (const t of manifest)
    assert(registered.has(t.id), "Registre o novo ID: " + t.id);
  writeFileSync(
    "docs/content-manifest.json",
    JSON.stringify({ baseline, manifest }, null, 2) + "\n",
  );
  writeFileSync(
    "docs/CURRICULUM_MAP.md",
    "# Mapa de estudo\n\nSequência editorial. O Fundamental retoma números, relações, espaço e dados a cada ano. No Médio, funções precedem os modelos periódicos e a análise de dados. Complexos e aprofundamentos são extensões. Exames são preparação autoral. Nenhum código oficial atribuído.\n\n" +
      lessons
        .map(
          (l) =>
            "## " +
            l.year +
            "º " +
            (l.year < 4 ? "EM" : "EF") +
            " · " +
            l.unit +
            " · " +
            l.title +
            "\n\n/curso/" +
            l.id +
            " · Pré-requisito " +
            (l.prerequisite || "contagem básica") +
            "\n\n" +
            l.topics.join(" · "),
        )
        .join("\n\n") +
      "\n",
  );
  console.log({
    modules: lessons.length,
    items: items.length,
    targets: manifest.length,
  });
  return { lessons, items };
}
