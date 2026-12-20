import { useState } from "react";
const names = [
  "Frações",
  "Reta numérica",
  "Rotação de triângulos",
  "Prisma retangular",
  "Probabilidade",
  "Juros compostos",
  "Matriz 2 × 2",
  "Ciclo trigonométrico",
  "Conversor de unidades",
  "Gráfico de barras",
  "Calculadora científica",
];
const fmt = (n: number) =>
  Number.isFinite(n)
    ? n.toLocaleString("pt-BR", { maximumFractionDigits: 6 })
    : "Fora do domínio";
function Experiment({ index }: { index: number }) {
  const [a, A] = useState(3),
    [b, B] = useState(5),
    [c, C] = useState(2),
    [d, D] = useState(1),
    [trials, T] = useState([0, 0]),
    [op, O] = useState(0);
  const angle = (a * Math.PI) / 180,
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  function control(
    title: string,
    x: number,
    set: (n: number) => void,
    min = 1,
    max = 12,
  ) {
    return (
      <label>
        {title} · {x}
        <input
          type="range"
          value={x}
          min={min}
          max={max}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
    );
  }
  if (index === 0)
    return (
      <>
        {control("Partes iguais", b, (v) => {
          B(v);
          A(Math.min(a, v));
        })}
        {control("Partes tomadas", a, A, 0, b)}
        <div className="flex" aria-hidden>
          {Array.from({ length: b }, (_, i) => (
            <div
              key={i}
              style={{
                border: "1px solid currentColor",
                height: 50,
                flex: 1,
                background: i < a ? "var(--blue)" : "var(--paper)",
              }}
            />
          ))}
        </div>
        <output>
          {a}/{b} ≈ {fmt((100 * a) / b)}%
        </output>
      </>
    );
  if (index === 1)
    return (
      <>
        {control("Origem do deslocamento", a, A, -10, 10)}
        {control("Deslocamento", b, B, -10, 10)}
        <svg
          viewBox="0 0 440 80"
          role="img"
          aria-label={"De " + a + " até " + (a + b)}
        >
          <path d="M20 35h400" stroke="currentColor" />
          {Array.from({ length: 9 }, (_, i) => (
            <text
              key={i}
              x={20 + 50 * i}
              y={58}
              textAnchor="middle"
              fill="currentColor"
              fontSize={12}
            >
              {i * 5 - 20}
            </text>
          ))}
          <line
            x1={220 + 10 * a}
            x2={220 + 10 * (a + b)}
            y1={35}
            y2={35}
            stroke="var(--blue)"
            strokeWidth="6"
          />
          <circle cx={220 + 10 * (a + b)} cy={35} r="7" fill="#ed8147" />
        </svg>
        <output>
          {a} + ({b}) = {a + b}
        </output>
      </>
    );
  if (index === 2 || index === 7)
    return (
      <>
        {control("Ângulo em graus", a, A, -360, 360)}
        <svg
          viewBox="-125 -125 250 250"
          style={{ maxWidth: 380 }}
          role="img"
          aria-label={names[index] + " a " + a + " graus"}
        >
          <path stroke="currentColor" d="M-120 0H120M0 -120V120" />
          {index === 7 ? (
            <>
              <circle r="100" fill="none" stroke="currentColor" />
              <path
                d={`M0 0L${100 * cos} ${-100 * sin}V0`}
                fill="none"
                stroke="var(--blue)"
                strokeWidth="3"
              />
              <circle r="5" cx={100 * cos} cy={-100 * sin} fill="#dc672a" />
            </>
          ) : (
            <>
              <polygon
                points="0,0 80,0 80,-50"
                fill="none"
                stroke="currentColor"
                strokeDasharray="3"
              />
              <polygon
                points="0,0 80,0 80,-50"
                fill="var(--blue)"
                opacity=".7"
                transform={"rotate(" + -a + ")"}
              />
            </>
          )}
        </svg>
        <output>
          {index === 7
            ? "Seno " +
              fmt(sin) +
              " · Cosseno " +
              fmt(cos) +
              " · Tangente " +
              (Math.abs(cos) < 1e-10 ? "indefinida" : fmt(sin / cos))
            : "A rotação preserva os lados e a área de 2 000 unidades quadradas."}
        </output>
      </>
    );
  if (index === 3) {
    const points = Array.from({ length: 8 }, (_, i) => {
      const x = (i & 1 ? a : -a) * 5,
        z = (i & 2 ? b : -b) * 5,
        y = (i & 4 ? c : -c) * 5,
        t = (d * Math.PI) / 180;
      return [
        x * Math.cos(t) - z * Math.sin(t),
        y + 0.35 * (x * Math.sin(t) + z * Math.cos(t)),
      ];
    });
    return (
      <>
        {control("Largura", a, A)}
        {control("Profundidade", b, B)}
        {control("Altura", c, C)}
        {control("Giro", d, D, 0, 360)}
        <svg
          viewBox="-100 -110 200 220"
          style={{ maxWidth: 320 }}
          role="img"
          aria-label="Projeção das doze arestas do prisma"
        >
          {points.map(([x, y], i) =>
            [1, 2, 4].map(
              (bit) =>
                !(bit & i) && (
                  <line
                    key={bit}
                    x1={x}
                    y1={y}
                    x2={points[i + bit][0]}
                    y2={points[i + bit][1]}
                    stroke="var(--blue)"
                    strokeWidth="1.5"
                  />
                ),
            ),
          )}
        </svg>
        <output>
          Volume {a * b * c} · Área total {2 * (a * b + a * c + b * c)}
        </output>
      </>
    );
  }
  if (index === 4)
    return (
      <>
        <p>Compare a frequência de caras à probabilidade teórica de 50%.</p>
        <button
          onClick={() =>
            T([
              trials[0] +
                Array.from({ length: 100 }, () =>
                  Number(Math.random() < 0.5),
                ).reduce((x, y) => x + y, 0),
              trials[1] + 100,
            ])
          }
        >
          Simular 100 lançamentos
        </button>
        <button onClick={() => T([0, 0])}>Zerar</button>
        <output>
          {trials[1]
            ? trials[0] +
              " caras em " +
              trials[1] +
              " · " +
              fmt((100 * trials[0]) / trials[1]) +
              "%"
            : "Nenhum lançamento"}
        </output>
      </>
    );
  if (index === 5)
    return (
      <>
        {control("Capital em reais", a, A, 1, 5000)}
        {control("Taxa mensal (%)", b, B, 0, 15)}
        {control("Meses", c, C, 0, 60)}
        <output>
          Saldo sem aportes ·{" "}
          {(a * (1 + b / 100) ** c).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}
        </output>
      </>
    );
  if (index === 6 || index === 9)
    return (
      <>
        <div className="grid grid-cols-2 gap-3">
          {[a, b, c, d].map((v, i) => (
            <label key={i}>
              {"ABCD"[i]}{" "}
              <input
                type="number"
                value={v}
                min={index === 9 ? 0 : -9999}
                max={9999}
                onChange={(e) =>
                  [A, B, C, D][i](
                    Math.max(
                      index === 9 ? 0 : -9999,
                      Math.min(9999, +e.target.value),
                    ),
                  )
                }
              />
            </label>
          ))}
        </div>
        {index === 6 ? (
          <output>
            Determinante · {a} × {d} − {b} × {c} = {fmt(a * d - b * c)}
          </output>
        ) : (
          [a, b, c, d].map((v, i) => (
            <div key={i}>
              {"ABCD"[i]} · {v}
              <div
                style={{
                  background: "var(--blue)",
                  height: 18,
                  width: (100 * v) / Math.max(a, b, c, d, 1) + "%",
                }}
              />
            </div>
          ))
        )}
      </>
    );
  const conversions = [
    "m → cm",
    "m² → cm²",
    "m³ → L",
    "kg → g",
    "h → min",
    "°C → °F",
  ];
  const functionsList = [
    "√x",
    "x²",
    "ln x",
    "log₁₀ x",
    "sen x (graus)",
    "cos x (graus)",
    "tan x (graus)",
  ];
  return (
    <>
      <div className="row">
        <input
          aria-label="Entrada"
          type="number"
          value={a}
          onChange={(e) => A(+e.target.value)}
        />
        <select
          aria-label="Cálculo"
          value={op}
          onChange={(e) => O(+e.target.value)}
        >
          {(index === 8 ? conversions : functionsList).map((v, i) => (
            <option key={i} value={i}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <output>
        {fmt(
          index === 8
            ? [a * 100, a * 10000, a * 1000, a * 1000, a * 60, a * 1.8 + 32][op]
            : [
                Math.sqrt(a),
                a * a,
                Math.log(a),
                Math.log10(a),
                sin,
                cos,
                Math.abs(cos) < 1e-10 ? NaN : sin / cos,
              ][op],
        )}
      </output>
    </>
  );
}
export default function Explore() {
  const [index, I] = useState(0);
  return (
    <section className="box">
      <h2>Explorar conceitos</h2>
      <select
        aria-label="Experimento"
        value={index}
        onChange={(e) => I(Number(e.target.value))}
      >
        {names.map((n, i) => (
          <option value={i} key={i}>
            {n}
          </option>
        ))}
      </select>
      <Experiment key={index} index={index} />
    </section>
  );
}
