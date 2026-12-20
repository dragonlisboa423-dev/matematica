type Fraction = [bigint, bigint];
const normalize = (s: string) =>
  s.normalize("NFKC").replaceAll("−", "-").replace(/\s/g, "").toLowerCase();

function fraction(s: string): Fraction | undefined {
  const parts = s.split("/");
  if (parts.length > 2) return;
  function decimal(raw: string): Fraction | undefined {
    if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw) || raw.length > 36)
      return;
    const places = raw.split(/[.,]/)[1]?.length ?? 0;
    return [BigInt(raw.replace(/[.,]/, "")), 10n ** BigInt(places)];
  }
  const a = decimal(parts[0]);
  const b = parts.length === 2 ? decimal(parts[1]) : ([1n, 1n] as Fraction);
  if (a && b && b[0]) return [a[0] * b[1], a[1] * b[0]];
}
const same = (a: Fraction, b: Fraction) => a[0] * b[1] === b[0] * a[1];

function special(s: string) {
  // Single exact monomial with π, a degree symbol, or a square root.
  const m = s.match(
    /^([+-]?[\d.,/]*)(?:[×*])?(π|pi|°|√(?:\(\d+\)|\d+))(?:\/(\d+))?$/,
  );
  if (!m) return;
  const a = fraction(m[1] === "-" ? "-1" : m[1] === "+" || !m[1] ? "1" : m[1]);
  if (!a || m[3] === "0") return;
  const [n, d] = a;
  const denominator = d * BigInt(m[3] || "1");
  if (m[2].startsWith("√")) {
    const radicand = BigInt(m[2].slice(1).replace(/[()]/g, ""));
    return {
      kind: "root",
      value: [n * n * radicand, denominator * denominator] as Fraction,
      negative: radicand !== 0n && n * denominator < 0n,
    };
  }
  return {
    kind: m[2] === "°" ? "degree" : "pi",
    value: [n, denominator] as Fraction,
    negative: false,
  };
}

function polynomial(s: string) {
  if (!s.includes("x") || s.length > 100) return;
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== s || terms.length > 12) return;
  const coefficients = new Map<number, Fraction>();
  for (const term of terms) {
    const monomial = term.match(
      /^([+-]?(?:\d+(?:[.,]\d+)?(?:\/\d+)?)?)(?:[×*])?x(?:\^([0-9]))?$/,
    );
    const raw = monomial ? monomial[1] : term;
    const v = fraction(
      monomial && ["", "-", "+"].includes(raw) ? raw + "1" : raw,
    );
    if (!v) return;
    const power = monomial ? Number(monomial[2] ?? 1) : 0;
    const [a, b] = coefficients.get(power) ?? [0n, 1n];
    coefficients.set(power, [a * v[1] + b * v[0], b * v[1]]);
  }
  return coefficients;
}

export function editorialGrade(input: string, expected: string, type: string) {
  if (type === "resposta discursiva") return "review";
  const a = normalize(input),
    b = normalize(expected);
  // Never collapse whitespace inside scalar input ("1 2" is not 12).
  if (/\d\s+\d/.test(input))
    return type === "numérico" ? "incorrect" : "review";
  const x = fraction(a),
    y = fraction(b);
  if (y && type === "numérico")
    return x && same(x, y) ? "correct" : "incorrect";
  if (x && y && same(x, y)) return "correct";
  if (a === b && a && !b.includes("/0")) return "correct";
  const p1 = polynomial(a),
    p2 = polynomial(b);
  if (
    p1 &&
    p2 &&
    Array.from({ length: 10 }, (_, i) => i).every((i) =>
      same(p1.get(i) ?? [0n, 1n], p2.get(i) ?? [0n, 1n]),
    )
  )
    return "correct";
  const left = special(a),
    right = special(b);
  if (
    left &&
    right &&
    left.kind === right.kind &&
    left.negative === right.negative &&
    same(left.value, right.value)
  )
    return "correct";
  // A semicolon allows decimal commas. Commas without semicolons denote coordinates/elements.
  function sequence(s: string) {
    const separator = s.includes(";") ? ";" : ",";
    const values = s.slice(1, -1).split(separator).map(fraction);
    return values.every((v) => v !== undefined)
      ? (values as Fraction[])
      : undefined;
  }
  if (
    /^(\{.*\}|\(.*\)|\[.*\]|\[.*\)|\(.*\])$/.test(b) &&
    a[0] === b[0] &&
    a.at(-1) === b.at(-1)
  ) {
    const p = sequence(a),
      q = sequence(b);
    if (p && q) {
      const equivalent = b.startsWith("{")
        ? p.every((v) => q.some((w) => same(v, w))) &&
          q.every((w) => p.some((v) => same(v, w)))
        : p.length === q.length && p.every((v, i) => same(v, q[i]));
      if (equivalent) return "correct";
    }
  }
  return "review";
}
