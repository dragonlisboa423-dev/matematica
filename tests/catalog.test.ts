import { expect, test } from "vitest";
import { lessons, questions, check } from "../src/subjects/pilot";
import { byId, nodes, search, years } from "../src/services/catalog";
test("integridade das rotas e filtros", () => {
  expect(years).toHaveLength(7);
  expect(nodes).toHaveLength(781);
  for (const n of nodes) {
    expect(byId.get(n.id)).toBe(n);
    if (n.parent) expect(byId.has(n.parent)).toBe(true);
  }
  expect(search(years[1].id, "equacoes", "Básico", true)).toHaveLength(1);
});
test("gabarito independente e entradas inválidas", () => {
  expect(lessons.flatMap((l) => l.examples)).toHaveLength(6);
  expect(lessons.flatMap((l) => l.cards)).toHaveLength(6);
  expect(questions).toHaveLength(15);
  [
    15 - 9,
    -7 + 4,
    35 / 5,
    3 * 4,
    18 / 2 - 4,
    12 / 3 + 1,
    3 * 2,
    (6 + 2) / (4 - 2),
    (29 - 5) / 2,
    (31 - 4) / 3,
    26 / 2 - 5,
    (22 - 7) / 3,
    10 + 6,
    25 / 5 - 2,
    (35 - 3) / 4,
  ].forEach((x, i) => {
    expect(check(String(x), i)).toBe(true);
    expect(check(String(x + 1), i)).toBe(false);
    expect(check("alert(1)", i)).toBe(false);
  });
});
