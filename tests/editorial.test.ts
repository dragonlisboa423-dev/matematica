import { expect, test } from "vitest";
import { editorialGrade } from "../worker/editorial-math";

test("equivalências exatas e limites do corretor editorial", () => {
  for (const [given, expected] of [
    ["−1,20", "-6/5"],
    ["{3; 1/2}", "{0,5; 3}"],
    ["[1/2; 2]", "[0,5; 2]"],
    ["(3/2; -1)", "(1,5; -1)"],
    ["π/4", "2π/8"],
    ["√8", "2√2"],
    ["2x+x-1", "-1+3x"],
  ])
    expect(editorialGrade(given, expected, "resposta aberta")).toBe("correct");
  expect(editorialGrade("12.0000001", "12", "numérico")).toBe("incorrect");
  expect(editorialGrade("1 2", "12", "numérico")).toBe("incorrect");
  expect(editorialGrade("1/0", "12", "numérico")).toBe("incorrect");
  expect(editorialGrade("(1/2; 2]", "[0,5; 2]", "resposta aberta")).toBe(
    "review",
  );
  expect(editorialGrade("3", "3", "resposta discursiva")).toBe("review");
});
