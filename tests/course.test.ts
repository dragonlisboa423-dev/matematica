import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { drill, numeric } from "../worker/drills";
const answers: Record<number, number[]> = {
  6: [
    6000,
    120 + 40 / 5,
    Math.floor(357 / 10),
    (36 / 6) * 2 + 1,
    Math.ceil(75 / 12),
    8 * 19 - 6,
    2 ** 4 + 3 ** 2,
    Math.sqrt(144),
    Math.round(6749 / 100) * 100,
    24,
    6,
    9 - 6,
    24 / 6,
    (8 * 3) / 4,
    Math.floor(23 / 5),
    0.5 + 0.25,
    0.75 / 0.125,
    10 - 3.45 * 2,
    5 + 5 * 4,
    (31 - 3) / 4,
    (35 / 7) * 5,
    90 - 36,
    180 * 4,
    180 - 65 * 2,
    5 + 2,
    6 / 2,
    6,
    2.35 * 1e3,
    29 - 12,
    100 ** 2 / 2,
    4 * Math.sqrt(81),
    (12 * 7) / 2,
    15 - 9,
    (3 / 6) * 100,
    3 * 4,
    2 / 10,
    7 * 5,
    (12 / 40) * 100,
    32 - 14 - 9,
  ],
  7: [
    -15 + 3 * 4,
    14,
    -0.5 + 0.75,
    Math.sqrt(0.81),
    (35 / 5) * 8,
    180 / 9,
    50 * 1.12,
    (20 / 80) * 100,
    18 / 2 + 3,
    11 - 4 * 3,
    -5,
    4,
    10 * 3.14,
    12 / 3 / 2,
    180 - 360 / 8,
    4 + 7 - 1,
    9 * 6,
    280 / 35,
    17 - 8,
    (360 * 15) / 60,
  ],
  8: [
    11,
    1,
    2 ** -3,
    Math.log10(560000 / 5.6),
    10 * 9,
    200 * 0.9 ** 2,
    4 + 7,
    6 / 3,
    (16 - 4) / 2,
    -Math.sqrt(75 / 3),
    3 + 4 * 9,
    (120 / 6) * 5 * 4,
    13,
    126 / 2,
    3.14 * 10 ** 2,
    (20 * 25 * 40) / 1000,
    (5 + 9) / 2,
    (18 / 60) * 100,
  ],
  9: [
    27 ** (2 / 3),
    5,
    200 * 1.05 ** 2,
    800 * 0.02 * 3,
    (49 - 16) / 11,
    -6 / 2,
    (7 + Math.sqrt(49 - 40)) / 2,
    4 ** 2 - 4 * 2 * 3,
    (1 - 7) / 3,
    (-3) ** 2 - 4,
    210 / 70,
    (8 * 200) / 100,
    (2 * 12) / 3,
    Math.sqrt(169 - 25),
    3 / 4,
    110 / 2,
    Math.hypot(3, 4),
    17 * 6,
    0.5 ** 2,
    9 - 1 - (6 - 4),
  ],
  1: [
    4,
    50 - 28 - 24 + 10,
    3 - 7,
    7,
    6 / 2,
    0,
    (2 * 3 + 1) ** 2,
    (21 + 3) / 4,
    8 / 2,
    8 + 2 * 4,
    Math.log(81) / Math.log(3),
    3,
    Math.log2(1 / 8),
    3 ** 2 + 1,
    4 + 6 * 9,
    3 * (2 ** 5 - 1),
    20 * 0.6,
    12 * 50 ** 2,
  ],
  2: [
    (180 * 3) / 4,
    Math.sqrt(1 - 0.6 ** 2),
    3,
    Math.sin(2 * Math.asin(0.6)),
    Math.hypot(6, 8),
    4 / Math.sin(Math.PI / 6),
    3 * 5 - 2 * 4,
    3 * 4,
    3 * 8 - 21,
    0,
    120 / 12,
    (8 * 7 * 6) / 6,
    10,
    3 ** 3,
    0.4 + 0.5 - 0.4 * 0.5,
    6 / 15,
    12 + 8 - 2,
    (4 * 3 * 10) / 2,
    9 * 5,
    4 * 5 ** 2,
    (1.1 ** 2 - 1) * 100,
    (1.21 / 1.1 - 1) * 100,
  ],
  3: [
    (-2 + 5 + 9) / 3,
    (4 * 5 - 2) / 2,
    -1 / 4,
    5 + 3,
    Math.sqrt(49),
    2,
    4 + 9,
    -1,
    27 - 6 + 4,
    2 * 3,
    10 / 2,
    3,
    (6 + 9 * 2) / 3,
    Math.sqrt((9 + 9) / 2),
    1 - 0.5 ** 3,
    20 * 0.3,
    0.5 * 4 * 30,
    Math.ceil(600 / 45),
    2 * 5,
    4 * (6 - 1),
    8 / 2 + 2,
    3,
  ],
};
for (const [year, key] of Object.entries(answers)) {
  test("gabaritos e geradores do ano " + year, () => {
    let i = 0,
      j = 0;
    for (const row of readFileSync("database/course/" + year + ".txt", "utf8")
      .trim()
      .split(/\r?\n/)) {
      if (!row.startsWith("@")) {
        expect(+row.split("|")[1], row).toBeCloseTo(key[i++], 8);
        continue;
      }
      const id = year + "-" + ++j;
      const variants = new Set<string>();
      for (let seed = 0; seed < 343; seed++) {
        const x = drill(id, seed);
        if (
          !Number.isFinite(x.answer) ||
          !x.solution ||
          !x.solutionHint ||
          !x.prompt ||
          x.prompt.includes("undefined")
        )
          throw Error(id);
        variants.add(x.prompt);
      }
      expect(variants.size).toBeGreaterThanOrEqual(7);
    }
    expect(i).toBe(key.length);
  });
}
test("domínio e equivalência numérica", () => {
  expect(numeric("1,25")).toBe(numeric("5/4"));
  expect(numeric("−2")).toBe(-2);
  for (const bad of ["", "1/0", "1/2/3", "Infinity", "NaN", "2*3"])
    expect(Number.isFinite(numeric(bad))).toBe(false);
  expect(() => drill("6-1", 343)).toThrow();
  expect(() => drill("6-1", -1)).toThrow();
});
test("banco adicional do primeiro módulo", () => {
  const key = [
    0,
    10000,
    6,
    3005,
    0,
    17,
    420,
    3,
    49999,
    104 - 98 - 1,
    9900,
    2035,
    2058,
    (376 + 424) / 2,
    8000 / 80,
    40 + 9,
    32100,
    1300 + 240 + 18,
    49 + 35,
    13,
    3 * 3 * 2,
    74,
    73 - 37,
    10002,
    4,
    500 - 40,
    367 * 2,
    97 + 6,
    399 - 300 + 1,
    13012 - 12998,
    4079 % 100,
    1250 + 400,
    9 + 180 + 63,
    9,
    432 / 9,
    90,
    11 * 45,
  ];
  const rows = readFileSync("database/course/6-1-extra.txt", "utf8")
    .trim()
    .split(/\r?\n/);
  expect(rows.map((r) => Number(r.split("|")[1]))).toEqual(key);
});
test("opções válidas para resultados fracionários", () => {
  for (const [lesson, seed, expected] of [
    ["6-1", 0, 202],
    ["7-2", 0, -8],
    ["8-4", 0, -4],
    ["9-8", 0, 0.5],
    ["1-7", 0, 2],
    ["2-10", 0, 32 / 3],
    ["3-8", 0, 0.25],
  ] as const)
    expect(drill(lesson, seed).answer).toBeCloseTo(expected, 8);
});
