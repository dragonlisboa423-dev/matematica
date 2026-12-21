import { useState, type ReactNode } from "react";

const families: Record<string, string> = {};
for (const [family, files] of Object.entries({
  number: "reta posição operações",
  fraction: "frações porcentagem",
  balance: "balança álgebra",
  cartesian: "cartesiano simetria rotação transformação escala",
  function:
    "retaafim parábola modular exponencial logaritmo funcoes direta inversa trigonda potência",
  circle: "círculo ciclo",
  triangle: "triângulo trigtri pitagoras tales ângulos",
  matrix: "matriz",
  solid: "sólidos planificação volume vistas cilindro cone esfera tronco",
  tree: "árvore combinatoria pascal",
  data: "dados média amostra setores probabilidade",
  logic: "venn logica",
  finance: "orçamento",
}))
  for (const name of files.split(" ")) families[name] = family;

const points = (xy: number[][]) => xy.map(([x, y]) => x + "," + y).join(" ");
const axes = <path d="M20 90H300M160 8V170" strokeWidth="1" fill="none" />;
const box = (x: number, y: number, w: number, h: number, filled = false) => (
  <rect
    x={x}
    y={y}
    width={w}
    height={h}
    fill={filled ? "currentColor" : "none"}
    fillOpacity=".27"
  />
);
function diagram(
  family: string,
  name: string,
  n: number,
): { value: string; drawing: ReactNode } {
  switch (family) {
    case "number": {
      const k = n - 5;
      return {
        value: "n = " + k + " · distância até zero = " + Math.abs(k),
        drawing: (
          <>
            {axes}
            {Array.from({ length: 9 }, (_, i) => (
              <g key={i}>
                <path d={`M${80 + 20 * i} 84v12`} />
                <text x={80 + 20 * i} y="118" textAnchor="middle">
                  {i - 4}
                </text>
              </g>
            ))}
            <circle cx={160 + 20 * k} cy="90" r="6" fill="currentColor" />
          </>
        ),
      };
    }
    case "fraction":
      return {
        value: `${n}/10 = ${n * 10}% · ${10 - n} partes sem preenchimento`,
        drawing: (
          <>
            {Array.from({ length: 10 }, (_, i) => (
              <g key={i}>{box(20 + i * 28, 60, 28, 48, i < n)}</g>
            ))}
          </>
        ),
      };
    case "balance":
      return {
        value: `x + ${n} = ${3 + n}. Subtraindo ${n} dos dois lados, x = 3.`,
        drawing: (
          <>
            <path d="M45 100h230M160 100l-25 45h50z" fill="none" />
            {box(55, 57, 54, 42, true)}
            <text x="80" y="84" textAnchor="middle">
              x
            </text>
            <text x="118" y="84">
              + {n}
            </text>
            <text x="218" y="84">
              {3 + n}
            </text>
          </>
        ),
      };
    case "cartesian": {
      const delta = n - 5;
      const original = [
        [0, 0],
        [2, 0],
        [0, 1],
      ];
      const changed = original.map(([x, y]) => {
        if (name === "simetria") return [-x, y + delta];
        if (name === "rotação")
          return Array.from({ length: n % 4 }).reduce<[number, number]>(
            ([a, b]) => [-b, a],
            [x, y],
          );
        if (name === "escala") return [(x * n) / 2, (y * n) / 2];
        return [x + delta, y + 1];
      });
      const render = (p: number[][]) =>
        points(p.map(([x, y]) => [160 + x * 14, 90 - y * 14]));
      return {
        value: `(0,0), (2,0), (0,1) → ${changed.map((p) => "(" + p.join("; ") + ")").join(", ")}`,
        drawing: (
          <>
            {axes}
            <polygon
              points={render(original)}
              fill="none"
              strokeDasharray="4"
            />
            <polygon
              points={render(changed)}
              fill="currentColor"
              fillOpacity=".25"
            />
          </>
        ),
      };
    }
    case "function": {
      const b = n - 5;
      const forms: Record<string, [string, (x: number) => number]> = {
        parábola: [`x² + (${b})`, (x) => x * x + b],
        modular: [`|x| + (${b})`, (x) => Math.abs(x) + b],
        exponencial: [`2ˣ + (${b})`, (x) => 2 ** x + b],
        logaritmo: [`log₂(x) + (${b})`, (x) => Math.log2(x) + b],
        inversa: [`${n}/x`, (x) => n / x],
        direta: [`${n}x`, (x) => n * x],
        potência: [`x^${n}`, (x) => x ** n],
        trigonda: [`sen(x) + (${b})`, (x) => Math.sin(x) + b],
      };
      const [label, f] = forms[name] || [
        `2x + (${b})`,
        (x: number) => 2 * x + b,
      ];
      const range = (start: number, end: number) =>
        points(
          Array.from({ length: 85 }, (_, i) => {
            const x = start + ((end - start) * i) / 84;
            return [160 + 26 * x, 90 - 14 * f(x)];
          }),
        );
      const domain =
        name === "inversa"
          ? "x diferente de zero"
          : name === "logaritmo"
            ? "x maior que zero"
            : "todos os reais";
      return {
        value: `f(x) = ${label} · domínio: ${domain} · f(1) = ${f(1)}`,
        drawing: (
          <>
            {axes}
            <polyline
              fill="none"
              points={range(
                ["inversa", "logaritmo"].includes(name) ? 0.08 : -5,
                5,
              )}
            />
            {name === "inversa" && (
              <polyline fill="none" points={range(-5, -0.08)} />
            )}
          </>
        ),
      };
    }
    case "circle": {
      if (name === "círculo")
        return {
          value: `Raio = ${n} · diâmetro = ${2 * n} · área = ${n * n}π`,
          drawing: (
            <>
              <circle cx="160" cy="90" r={8 * n} fill="none" />
              <path d={`M${160 - 8 * n} 90h${16 * n}`} />
            </>
          ),
        };
      const angle = (n - 1) * 30,
        rad = (angle * Math.PI) / 180;
      const x = 160 + 62 * Math.cos(rad),
        y = 90 - 62 * Math.sin(rad);
      return {
        value: `${angle}° = ${n - 1}π/6 rad · sen ≈ ${Math.sin(rad).toFixed(3)} · cos ≈ ${Math.cos(rad).toFixed(3)} · tan ≈ ${Math.abs(Math.cos(rad)) < 1e-10 ? "indefinida" : Math.tan(rad).toFixed(3)}`,
        drawing: (
          <>
            {axes}
            <circle cx="160" cy="90" r="62" fill="none" />
            <path d={`M160 90L${x} ${y}V90`} fill="none" />
            <circle cx={x} cy={y} r="5" />
          </>
        ),
      };
    }
    case "triangle":
      return {
        value: `Catetos: 4 e ${n} · hipotenusa: √${16 + n * n} · área: ${2 * n}`,
        drawing: (
          <>
            <polygon points={`80,140 160,140 80,${140 - 13 * n}`} fill="none" />
            <path d="M80 129h11v11" fill="none" />
          </>
        ),
      };
    case "matrix": {
      const row = (n - 1) % 2,
        col = Math.floor((n - 1) / 2) % 2;
      const a = [
          [1, 2],
          [3, 4],
        ][row],
        b = [
          [2, 3],
          [1, 4],
        ][col];
      return {
        value: `C${row + 1},${col + 1} = ${a[0]}×${b[0]} + ${a[1]}×${b[1]} = ${a[0] * b[0] + a[1] * b[1]}`,
        drawing: (
          <>
            {[1, 2, 3, 4, 2, 1, 3, 4].map((v, i) => {
              const x = 25 + (i >= 4 ? 165 : 0) + (i % 2) * 35,
                y = 40 + Math.floor((i % 4) / 2) * 38;
              return (
                <g key={i}>
                  {box(
                    x,
                    y,
                    34,
                    35,
                    i < 4 ? Math.floor(i / 2) === row : i % 2 === col,
                  )}
                  <text x={x + 17} y={y + 23} textAnchor="middle">
                    {v}
                  </text>
                </g>
              );
            })}
          </>
        ),
      };
    }
    case "solid": {
      if (name === "planificação") {
        const faces = [
          [80, 70],
          [120, 70],
          [160, 70],
          [200, 70],
          [120, 30],
          [120, 110],
        ];
        return {
          value: `Face ${n} de 6 · quatro faces em linha e duas ligadas à mesma face central`,
          drawing: faces.map(([x, y], i) => (
            <g key={i}>
              {box(x, y, 40, 40, i + 1 === n)}
              <text x={x + 20} y={y + 25} textAnchor="middle">
                {i + 1}
              </text>
            </g>
          )),
        };
      }
      const volume: Record<string, string> = {
        cilindro: `${4 * n}π`,
        cone: `${4 * n}π/3`,
        esfera: `${4 * n ** 3}π/3`,
        tronco: `${7 * n}π/3`,
      };
      const y = 130 - n * 8;
      const drawing =
        name === "esfera" ? (
          <>
            <circle cx="160" cy="90" r={n * 7} fill="none" />
            <ellipse cx="160" cy="90" rx={n * 7} ry={n * 2} fill="none" />
          </>
        ) : name in volume ? (
          <>
            <ellipse cx="160" cy="130" rx="40" ry="10" fill="none" />
            {name !== "cone" && (
              <ellipse
                cx="160"
                cy={y}
                rx={name === "tronco" ? 20 : 40}
                ry="10"
                fill="none"
              />
            )}
            <path
              d={`M120 130L${name === "cone" ? 160 : name === "tronco" ? 140 : 120} ${y}H${name === "cone" ? 160 : name === "tronco" ? 180 : 200}L200 130`}
              fill="none"
            />
          </>
        ) : (
          <>
            <path
              d={`M110 ${y}h80v${130 - y}h-80z M110 ${y}l20 -13h80l-20 13M210 ${y - 13}v${130 - y}l-20 13`}
              fill="none"
            />
            {Array.from({ length: n - 1 }, (_, i) => (
              <path key={i} d={`M110 ${y + (i + 1) * 8}h80l20 -13`} />
            ))}
          </>
        );
      return {
        value:
          name === "esfera"
            ? `Raio ${n} · volume ${volume[name]} u³`
            : name in volume
              ? `Altura ${n} · raio da base 2${name === "tronco" ? " e raio do topo 1" : ""} · volume ${volume[name]} u³`
              : `Base 4 × 3 · ${n} camadas unitárias · volume ${12 * n} u³`,
        drawing,
      };
    }
    case "tree": {
      if (name === "pascal") {
        const row = [1];
        for (let k = 1; k <= n; k++) row.push((row[k - 1] * (n - k + 1)) / k);
        return {
          value: `Linha ${n}: ${row.join(", ")} · soma = ${2 ** n}`,
          drawing: row.map((v, i) => (
            <text key={i} x={160 + (i - n / 2) * 28} y="90" textAnchor="middle">
              {v}
            </text>
          )),
        };
      }
      return {
        value: `Duas escolhas iniciais e ${n} continuações por escolha · ${2 * n} resultados ordenados`,
        drawing: (
          <>
            {[80, 240].map((x, i) => (
              <g key={x}>
                <path d={`M160 23L${x} 68`} />
                <text x={x} y="62">
                  {i === 0 ? "A" : "B"}
                </text>
                {Array.from({ length: n }, (_, k) => (
                  <path
                    key={k}
                    d={`M${x} 70L${x + (k - (n - 1) / 2) * 12} 142`}
                  />
                ))}
              </g>
            ))}
          </>
        ),
      };
    }
    case "data": {
      const counts = [3, 5, n];
      if (name === "setores") {
        const total = 8 + n;
        const point = (value: number) => {
          const angle = (value / total) * 2 * Math.PI - Math.PI / 2;
          return `${160 + 62 * Math.cos(angle)} ${88 + 62 * Math.sin(angle)}`;
        };
        const start = [0, 3, 8];
        return {
          value: `Setores A: 3/${total}, B: 5/${total}, C: ${n}/${total}`,
          drawing: counts.map((v, i) => (
            <g key={i}>
              <path
                d={`M160 88L${point(start[i])} A62 62 0 ${v > total / 2 ? 1 : 0} 1 ${point(start[i] + v)}z`}
                fillOpacity={0.15 + i * 0.12}
              />
              <text x="244" y={55 + 29 * i}>
                {"ABC"[i]}: {v}
              </text>
            </g>
          )),
        };
      }
      return {
        value: `Frequências: 3, 5 e ${n} · total ${8 + n} · média das frequências (${8 + n})/3 · frequência relativa de C = ${n}/${8 + n}`,
        drawing: (
          <>
            {counts.map((v, i) => (
              <g key={i}>
                {box(56 + i * 80, 138 - v * 10, 47, v * 10, true)}
                <text x={79 + i * 80} y={131 - v * 10} textAnchor="middle">
                  {v}
                </text>
                <text x={79 + i * 80} y="157" textAnchor="middle">
                  {"ABC"[i]}
                </text>
              </g>
            ))}
          </>
        ),
      };
    }
    case "logic":
      return {
        value: `Só A: 3 · só B: 5 · interseção: ${n} · união: ${8 + n}`,
        drawing: (
          <>
            <circle cx="122" cy="86" r="57" fill="none" />
            <circle cx="198" cy="86" r="57" fill="none" />
            <text x="97" y="91">
              3
            </text>
            <text x="153" y="91">
              {n}
            </text>
            <text x="217" y="91">
              5
            </text>
          </>
        ),
      };
    default:
      return {
        value: `Receita R$ 100 · despesa R$ ${10 * n} · saldo R$ ${100 - 10 * n}`,
        drawing: (
          <>
            {box(40, 45, 240, 22)}
            {box(40, 45, n * 24, 22, true)}
            <text x="40" y="100">
              Despesa preenchida / total
            </text>
          </>
        ),
      };
  }
}
export default function Diagram({ filename }: { filename: string }) {
  const name = filename.replace(/\.png$/, "");
  const family = families[name];
  const [n, set] = useState(3);
  if (!family) return null;
  const max =
    name === "ciclo"
      ? 12
      : name === "planificação"
        ? 6
        : family === "matrix"
          ? 4
          : family === "number"
            ? 9
            : 10;
  const labels: Record<string, string> = {
    number: "Posição",
    fraction: "Partes preenchidas",
    balance: "Termo acrescentado",
    cartesian:
      name === "rotação" ? "Quartos de volta" : "Parâmetro da transformação",
    function: "Parâmetro da função",
    circle: name === "ciclo" ? "Passo angular de 30°" : "Raio",
    triangle: "Cateto vertical",
    matrix: "Célula do produto",
    solid: name === "esfera" ? "Raio" : "Altura",
    tree: "Continuações por escolha",
    data: "Frequência de C",
    logic: "Elementos em comum",
    finance: "Despesa em dezenas",
  };
  const { value, drawing } = diagram(family, name, n);
  return (
    <details className="box">
      <summary>Explorar diagrama</summary>
      <label>
        {labels[family]}{" "}
        <input
          type="range"
          min="1"
          max={max}
          value={n}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
      <svg
        aria-hidden="true"
        viewBox="0 0 320 175"
        style={{ width: "100%", maxWidth: "34rem" }}
        stroke="currentColor"
        fill="currentColor"
      >
        {drawing}
      </svg>
      <p aria-live="polite">{value}</p>
      <button type="button" onClick={() => set(3)}>
        Reiniciar diagrama
      </button>
    </details>
  );
}
