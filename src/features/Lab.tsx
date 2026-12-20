import Explore from "./Explore";
import { useState } from "react";
import { add, subtract, multiply, divide } from "mathjs/number";
export function Graph({ curve = false }: { curve?: boolean }) {
  const [a, A] = useState(1),
    [b, B] = useState(curve ? -2 : 1);
  const f = (x: number) => a * x * (curve ? x : 1) + b;
  return (
    <figure className="plot">
      <div className="flex justify-between">
        <strong>
          f(x) = {a === 1 ? "" : a === -1 ? "−" : a}x{curve ? "²" : ""}{" "}
          {b < 0 ? "−" : "+"} {Math.abs(b)}
        </strong>
        <span>f(2) = {f(2)}</span>
      </div>
      <svg
        viewBox="0 0 400 220"
        role="img"
        aria-label="Gráfico cartesiano da função com ponto em x igual a dois"
      >
        <defs>
          <pattern
            id="grid"
            width="22"
            height="22"
            x="2"
            patternUnits="userSpaceOnUse"
          >
            <path d="M22 0H0V22" fill="none" stroke="#c3d4f2" />
          </pattern>
        </defs>
        <rect width="400" height="220" fill="url(#grid)" />
        <path d="M0 110H400m-200 -110V220" stroke="#62769e" />
        <g fontSize="12" fill="#354c75">
          <text x="386" y="102">
            x
          </text>
          <text x="209" y="13">
            y
          </text>
          {[-6, -4, -2, 0, 2, 4, 6].map((x) => (
            <text key={x} x={195 + x * 22} y="126">
              {x}
            </text>
          ))}
        </g>
        <path
          d={
            "M" +
            Array.from(
              { length: 401 },
              (_, i) => i + "," + (110 - 22 * f((i - 200) / 22)),
            ).join(" L")
          }
          stroke="#3157c8"
          fill="none"
          strokeWidth="3.5"
        />
        <circle
          cx="244"
          cy={110 - 22 * f(2)}
          r="6"
          fill="#f67b47"
          stroke="white"
          strokeWidth="2"
        />
      </svg>
      <div className="flex gap-5">
        {(
          [
            ["a", a, A],
            ["b", b, B],
          ] as const
        ).map(([l, v, set]) => (
          <label key={l}>
            {l} = {v}
            <input
              type="range"
              min="-4"
              max="4"
              value={v}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
        ))}
      </div>
    </figure>
  );
}
export function Balance() {
  const [x, set] = useState(2);
  return (
    <div className="box">
      <label>
        2x + 3 = 11　 ·　 x = {x}
        <input
          type="range"
          min="0"
          max="8"
          value={x}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <div
        className="beam"
        style={{ transform: "rotate(" + (4 - x) * 4 + "deg)" }}
      >
        {2 * x + 3}
        <span>11</span>
      </div>
      <div className="text-center">▲</div>
      <output>
        {x === 4
          ? "Em equilíbrio!"
          : x < 4
            ? "Aumente x para equilibrar."
            : "Diminua x para equilibrar."}
      </output>
    </div>
  );
}
export default function Lab() {
  const [a, A] = useState(3),
    [b, B] = useState(2),
    [op, O] = useState("+");
  const value = { "+": add, "−": subtract, "×": multiply, "÷": divide }[op]!(
    a,
    b,
  );
  return (
    <>
      <h1>Laboratório</h1>
      <h2>Calculadora</h2>
      <div className="row">
        <input
          aria-label="Primeiro número"
          type="number"
          value={a}
          onChange={(e) => A(+e.target.value)}
        />
        <select aria-label="Operação" onChange={(e) => O(e.target.value)}>
          {["+", "−", "×", "÷"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <input
          aria-label="Segundo número"
          type="number"
          value={b}
          onChange={(e) => B(+e.target.value)}
        />
        <output>
          = {Number.isFinite(value) ? String(value) : "Indefinido"}
        </output>
      </div>
      <h2>Função afim</h2>
      <Graph />
      <Explore />
      <h2>Equilíbrio de uma equação</h2>
      <Balance />
    </>
  );
}
