import { useState, type ReactNode } from "react";
import groups from "./models.json";
const num = (n: number) =>
  n.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
export function GuidedExample({
  examples,
  title,
}: {
  examples: { prompt: string; solution: string; answer?: string }[];
  title: string;
}) {
  const [index, select] = useState(0),
    [show, toggle] = useState(false);
  const item = examples[index];
  if (!item) return null;
  return (
    <section className="box explorer" aria-label={"Exemplo guiado de " + title}>
      <p className="tag">Pense antes de conferir</p>
      {examples.length > 1 && (
        <label>
          Escolha um exemplo
          <select
            value={index}
            onChange={(e) => {
              select(+e.target.value);
              toggle(false);
            }}
          >
            {examples.map((_, i) => (
              <option key={i} value={i}>
                Exemplo {i + 1}
              </option>
            ))}
          </select>
        </label>
      )}
      <h3>{item.prompt}</h3>
      <button type="button" aria-expanded={show} onClick={() => toggle(!show)}>
        {show ? "Ocultar resolução" : "Conferir raciocínio"}
      </button>
      {show && (
        <div className="reason">
          <p>{item.solution}</p>
          {item.answer && <strong>Resultado · {item.answer}</strong>}
        </div>
      )}
    </section>
  );
}
const modes = Object.entries(groups) as [keyof typeof groups, string[]][];
const axis = (
  <path
    d="M12 100H308M160 10V190"
    stroke="currentColor"
    opacity=".6"
    strokeWidth="1"
  />
);
const dot = (x: number, y: number) => (
  <circle cx={160 + x * 16} cy={100 - y * 16} r="5" fill="currentColor" />
);
export function Interactive({ id }: { id: string }) {
  const mode = modes.find(([, ids]) => ids.includes(id))?.[0];
  const [a, A] = useState(3),
    [b, B] = useState(4);
  if (!mode) return null;
  let left = "Abscissa",
    right = "Ordenada",
    min = -5,
    max = 5,
    caption = "",
    task = "",
    drawing: ReactNode;
  const x = 160 + a * 16,
    y = 100 - b * 16;
  switch (mode) {
    case "centroid": {
      const cx = (a + 1) / 3,
        cy = (b + 1) / 3;
      drawing = (
        <>
          {axis}
          <path
            d={`M96 132L240 52L${x} ${y}Z`}
            stroke="currentColor"
            fillOpacity=".12"
          />
          <path
            d={`M${x} ${y}L168 92 M96 132L${(x + 240) / 2} ${(y + 52) / 2}`}
            stroke="currentColor"
            strokeDasharray="4 3"
          />
          {dot(cx, cy)}
          {dot(a, b)}
        </>
      );
      caption = `A = (−4, −2), B = (5, 3), C = (${a}, ${b}) · G = (${num(cx)}; ${num(cy)}) · área = |9(y + 2) − 5(x + 4)| / 2 = ${num(Math.abs(9 * (b + 2) - 5 * (a + 4)) / 2)}`;
      task =
        "Mova C até coincidir com A. Observe a área se anular. Afaste C e identifique a interseção das medianas.";
      break;
    }
    case "slopes": {
      left = "Inclinação da primeira reta";
      right = "Inclinação da segunda reta";
      const angle = (Math.abs(Math.atan(a) - Math.atan(b)) * 180) / Math.PI;
      drawing = (
        <>
          {axis}
          {[a, b].map((m, i) => (
            <path
              key={i}
              d={`M0 ${100 + 160 * m + i * 16}l320 ${-320 * m}`}
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray={i ? "6 3" : undefined}
            />
          ))}
        </>
      );
      caption =
        `y = ${a}x e y = ${b}x − 1 · menor ângulo ≈ ${num(Math.min(angle, 180 - angle))}°` +
        (a === b ? " · paralelas" : a * b === -1 ? " · perpendiculares" : "");
      task =
        "Iguale as inclinações. Depois escolha 1 e −1. Como o produto das inclinações se relaciona com o ângulo reto?";
      break;
    }
    case "secant": {
      left = "Altura da reta";
      right = "Raio";
      min = 1;
      const dx = Math.sqrt(Math.max(0, b * b - a * a));
      drawing = (
        <>
          {axis}
          <circle
            cx={160}
            cy={100}
            r={16 * b}
            fill="none"
            stroke="currentColor"
          />
          <path
            d={`M30 ${100 - a * 16}h260M160 100v${-a * 16}`}
            stroke="currentColor"
          />
          {a <= b && (
            <>
              {dot(dx, a)}
              {dot(-dx, a)}
            </>
          )}
        </>
      );
      caption = `Reta y = ${a} · distância à origem = ${a} · raio = ${b} · ${a === b ? "tangente, um ponto" : a > b ? "externa, sem interseção" : "secante, x ≈ ±" + num(dx)}`;
      task =
        "Compare a distância do centro à reta com o raio. Encontre a posição em que há um único ponto comum.";
      break;
    }
    case "ellipse":
    case "hyperbola": {
      left = "Semieixo horizontal";
      right = "Semieixo vertical";
      min = 1;
      const h = mode === "hyperbola",
        c = Math.sqrt(Math.abs(a * a + (h ? 1 : -1) * b * b));
      drawing = (
        <>
          {axis}
          {h ? (
            [1, -1].map((k) => (
              <polyline
                key={k}
                points={Array.from({ length: 121 }, (_, i) =>
                  [
                    160 + k * 16 * a * Math.cosh((i - 60) / 30),
                    100 - 16 * b * Math.sinh((i - 60) / 30),
                  ].join(","),
                ).join(" ")}
                fill="none"
                stroke="currentColor"
              />
            ))
          ) : (
            <ellipse
              cx={160}
              cy={100}
              rx={a * 16}
              ry={b * 16}
              stroke="currentColor"
              fill="none"
            />
          )}
          {[1, -1].map((k) => (
            <g key={k}>{h || a >= b ? dot(k * c, 0) : dot(0, k * c)}</g>
          ))}
        </>
      );
      caption = `x²/${a * a} ${h ? "−" : "+"} y²/${b * b} = 1 · distância entre focos ≈ ${num(2 * c)} · excentricidade ≈ ${num(c / (h ? a : Math.max(a, b)))}`;
      task = h
        ? "Altere o eixo vertical. Observe como as duas ramas se abrem e como os focos se afastam dos vértices."
        : "Faça os semieixos iguais. Por que a distância entre os focos se anula?";
      break;
    }
    case "complex": {
      left = "Parte real";
      right = "Parte imaginária";
      drawing = (
        <>
          {axis}
          <path
            d={`M${x} ${y}L160 100L${160 - b * 16} ${100 - a * 16}`}
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
          {dot(a, b)}
          {dot(-b, a)}
          <text x={x + 6} y={y - 5}>
            z
          </text>
        </>
      );
      caption = `z = ${a} + (${b})i · iz = ${-b} + (${a})i · i²z = ${-a} + (${-b})i`;
      task =
        "Multiplicar por i gira o vetor um quarto de volta no sentido anti-horário. Experimente começar com 1 + 0i e repita o giro.";
      break;
    }
    case "roots": {
      left = "Primeira raiz";
      right = "Segunda raiz";
      const f = (u: number) => (u - a) * (u - b);
      drawing = (
        <>
          {axis}
          <polyline
            points={Array.from({ length: 291 }, (_, i) =>
              [15 + i, 100 - 3 * f((i - 145) / 16)].join(","),
            ).join(" ")}
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
          {dot(a, 0)}
          {dot(b, 0)}
        </>
      );
      caption =
        `(x − (${a}))(x − (${b})) = x² − (${a + b})x + (${a * b}) · Δ = ${(a - b) ** 2}` +
        (a === b ? " · raiz dupla" : " · duas raízes simples");
      task =
        "Faça as raízes coincidirem e observe o contato com o eixo horizontal. Para manter a soma, aumente uma e diminua a outra igualmente.";
      break;
    }
    case "remainder": {
      left = "Coeficiente de x";
      right = "Raiz do divisor";
      const rest = b * b + a * b + 1;
      drawing = (
        <>
          {axis}
          <polyline
            points={Array.from({ length: 291 }, (_, i) => {
              const u = (i - 145) / 16;
              return [15 + i, 100 - 1.7 * (u * u + a * u + 1)].join(",");
            }).join(" ")}
            fill="none"
            stroke="currentColor"
          />
          <path
            stroke="currentColor"
            strokeWidth="3"
            d={`M${160 + b * 16} 100v${-1.7 * rest}`}
          />
          <circle cx={160 + b * 16} cy={100 - 1.7 * rest} r={4} />
        </>
      );
      caption = `P(x) = x² + (${a})x + 1 · divisor x − (${b}) · quociente x + (${a + b}) · resto P(${b}) = ${rest}`;
      task =
        "A altura destacada mostra o resto com sinal. Faça o ponto tocar o eixo horizontal para encontrar um divisor exato.";
      break;
    }
    case "boxplot": {
      min = 0;
      max = 12;
      left = "Primeiro dado";
      right = "Segundo dado";
      const data = [a, b, 2, 4, 6, 8, 9].sort((x, y) => x - y),
        [, q1, , median, , q3] = data;
      const pos = (x: number) => 20 + 23 * x,
        lo = q1 - 1.5 * (q3 - q1),
        hi = q3 + 1.5 * (q3 - q1);
      const inside = data.filter((x) => x >= lo && x <= hi);
      drawing = (
        <>
          <path
            d={`M${pos(inside[0])} 90H${pos(inside.at(-1)!)}`}
            stroke="currentColor"
          />
          <rect
            x={pos(q1)}
            y="55"
            width={23 * (q3 - q1)}
            height="70"
            fillOpacity=".2"
            stroke="currentColor"
          />
          <path
            d={`M${pos(median)} 55v70`}
            strokeWidth="3"
            stroke="currentColor"
          />
          {data.map((v, i) => (
            <circle
              key={i}
              cx={pos(v)}
              cy={v < lo || v > hi ? 90 : 155}
              r="4"
            />
          ))}
        </>
      );
      caption = `Dados de entrada ${a}, ${b}, 2, 4, 6, 8, 9 · Q1 = ${q1} · mediana = ${median} · Q3 = ${q3} · cercas ${num(lo)} e ${num(hi)}`;
      task =
        "Ordene os dados e exclua a mediana das metades. Observe as medianas das metades nas bordas da caixa.";
      break;
    }
    case "correlation": {
      min = 0;
      max = 8;
      left = "Altura do primeiro ponto";
      right = "Altura do último ponto";
      const mean = (a + b + 4) / 3,
        divisor = Math.sqrt(
          2 * ((a - mean) ** 2 + (b - mean) ** 2 + (4 - mean) ** 2),
        );
      drawing = (
        <>
          {[a, 4, b].map((n, i) => (
            <circle key={i} cx={60 + i * 100} cy={180 - n * 20} r="6" />
          ))}
          <path
            d={`M60 ${180 - 20 * (mean - (b - a) / 2)}L260 ${180 - 20 * (mean + (b - a) / 2)}`}
            stroke="currentColor"
            strokeDasharray="5 3"
          />
        </>
      );
      caption = `(1, ${a}), (2, 4), (3, ${b}) · r ${divisor ? "≈ " + num((b - a) / divisor) : "indefinido por falta de variação"}`;
      task =
        "Inverta as alturas das extremidades e compare o sinal da correlação. Encontre um conjunto em que r não existe.";
      break;
    }
    case "binomial": {
      min = 1;
      max = 10;
      left = "Tentativas independentes";
      right = "Chance em décimos";
      const p = b / 10,
        probs = Array.from({ length: a + 1 }, (_, k) => {
          let c = 1;
          for (let j = 1; j <= k; j++) c *= (a - j + 1) / j;
          return c * p ** k * (1 - p) ** (a - k);
        });
      drawing = (
        <>
          {probs.map((v, k) => (
            <g key={k}>
              <rect
                x={10 + 27 * k}
                y={165 - 150 * v}
                width="22"
                height={150 * v}
              />
              <text x={21 + 27 * k} y="185" textAnchor="middle">
                {k}
              </text>
            </g>
          ))}
        </>
      );
      caption = `n = ${a} · p = ${num(p)} · P(X = 2) ≈ ${num(probs[2] ?? 0)} · média = ${num(a * p)}`;
      task =
        "Cada barra indica a chance do número de sucessos abaixo dela. Escolha uma moeda justa e experimente quatro lançamentos.";
      break;
    }
    case "finance": {
      min = 1;
      max = 10;
      left = "Taxa mensal em %";
      right = "Meses";
      const simple = 100 + a * b,
        compound = 100 * (1 + a / 100) ** b;
      drawing = (
        <>
          {[simple, compound].map((v, i) => (
            <g key={i}>
              <rect
                x={65 + i * 120}
                y={170 - v * 0.6}
                width="70"
                height={v * 0.6}
                opacity={i ? 0.85 : 0.55}
              />
              <text x={100 + 120 * i} y="190" textAnchor="middle">
                {i ? "Compostos" : "Simples"}
              </text>
            </g>
          ))}
        </>
      );
      caption = `R$ 100 por ${b} meses a ${a}% · simples R$ ${num(simple)} · compostos R$ ${num(compound)}`;
      task =
        "Comece com um mês e compare as colunas. Avance no tempo sem alterar a taxa. Sobre qual saldo incidem os juros?";
      break;
    }
    case "rate": {
      min = 0;
      max = 8;
      left = "Ponto de partida";
      right = "Ponto de chegada";
      const X = (v: number) => 30 + 30 * v,
        Y = (v: number) => 175 - 2.4 * v * v;
      drawing = (
        <>
          <path
            d="M30 175Q150 175 270 21.4"
            stroke="currentColor"
            fill="none"
            strokeWidth="2"
          />
          <path
            d={`M30 ${175 + 2.4 * a * b}l250 ${-20 * (a + b)}`}
            stroke="currentColor"
            strokeDasharray="4 3"
          />
          {[a, b].map((v, i) => (
            <circle key={i} cx={X(v)} cy={Y(v)} r="5" />
          ))}
        </>
      );
      caption = `s(t) = t² · s(${a}) = ${a * a} · s(${b}) = ${b * b} · ${a === b ? "a divisão 0/0 é indefinida, mas a tangente tem inclinação 2t = " + 2 * a : "inclinação da secante = (" + b * b + " − " + a * a + ") / (" + b + " − " + a + ") = " + (a + b)}`;
      task =
        "Aproxime o segundo ponto do primeiro. Para instantes distintos a taxa simplifica para a soma deles. Quando coincidem, veja a tangente obtida pelo limite.";
      break;
    }
    case "integral":
    case "energy": {
      min = 1;
      max = 10;
      left = mode === "energy" ? "Potência (kW)" : "Vazão final (L/min)";
      right = mode === "energy" ? "Tempo (h)" : "Tempo (min)";
      drawing = (
        <path
          d={`M20 180h${26 * b}v-${16 * a}${mode === "energy" ? "h-" + 26 * b : ""}Z`}
          stroke="currentColor"
          fillOpacity=".25"
        />
      );
      caption =
        mode === "energy"
          ? `Energia = ${a} kW × ${b} h = ${a * b} kWh`
          : `Volume = ${a} L/min × ${b} min / 2 = ${num((a * b) / 2)} L`;
      task =
        mode === "energy"
          ? "Compare retângulos com a mesma área. O que ocorre quando a potência dobra e o tempo cai pela metade?"
          : "A vazão cresce em linha reta desde zero. A área acumulada é metade da que se obteria mantendo a vazão final desde o início.";
      break;
    }
    case "scale": {
      min = 1;
      max = 10;
      left = "Medida no mapa (cm)";
      right = "Denominador em dezenas de mil";
      drawing = (
        <>
          {Array.from({ length: a }, (_, i) => (
            <rect
              key={i}
              x={10 + 30 * i}
              y="76"
              width="30"
              height="36"
              fillOpacity={i % 2 ? 0.2 : 0.8}
              stroke="currentColor"
            />
          ))}
          <text x="10" y="144">
            1 cm ↔ {100 * b} m
          </text>
        </>
      );
      caption = `Escala 1 para ${10000 * b} · ${a} cm representam ${100 * a * b} m = ${num((a * b) / 10)} km`;
      task =
        "Cada bloco mede um centímetro no mapa. Dobre o denominador sem mudar a distância desenhada e compare as medidas reais.";
      break;
    }
    case "radical": {
      min = 0;
      max = 8;
      left = "Deslocamento c";
      right = "Candidato x";
      const root = Math.sqrt(a + b);
      drawing = (
        <>
          {[root, b].map((v, i) => (
            <g key={i}>
              <text x="12" y={70 + i * 70}>
                {i ? "x" : "√(x+c)"}
              </text>
              <rect x={82} y={50 + i * 70} width={v * 28} height="25" />
            </g>
          ))}
        </>
      );
      caption = `c = ${a} · x = ${b} · √(${b} + ${a}) ≈ ${num(root)} ${root === b ? "=" : "≠"} ${b}`;
      task =
        "Faça as duas barras coincidirem. Para c = 2, por que o candidato negativo da equação quadrática não pode ser uma solução?";
      break;
    }
    case "logic": {
      min = 1;
      max = 8;
      left = "Inteiro n";
      right = "Limite k";
      const p = a <= b,
        q = a * a > a;
      drawing = (
        <>
          {["P", "Q", "P ⇒ Q"].map((s, i) => (
            <g key={i}>
              <text x={60 + 100 * i} y="60" textAnchor="middle">
                {s}
              </text>
              <rect
                x={20 + 100 * i}
                y="80"
                width="80"
                height="60"
                fillOpacity=".1"
              />
              <text x={60 + 100 * i} y="116" textAnchor="middle">
                {[p, q, !p || q][i] ? "V" : "F"}
              </text>
            </g>
          ))}
        </>
      );
      caption = `P: ${a} ≤ ${b} · Q: ${a * a} > ${a} · ${p && !q ? "contraexemplo" : "implicação verdadeira neste caso"}`;
      task =
        "Teste a afirmação de que todo inteiro positivo até k tem quadrado maior que ele próprio. Busque premissa verdadeira e conclusão falsa.";
      break;
    }
    case "graph": {
      min = 3;
      max = 10;
      left = "Vértices";
      right = "Limite de arestas";
      const points = Array.from({ length: a }, (_, i) => [
        160 + 80 * Math.cos((2 * Math.PI * i) / a),
        100 + 80 * Math.sin((2 * Math.PI * i) / a),
      ]);
      const edges = points
        .flatMap((_, i) => points.slice(i + 1).map((_, j) => [i, i + j + 1]))
        .slice(0, b);
      const degrees = points.map(
        (_, i) => edges.filter((e) => e.includes(i)).length,
      );
      drawing = (
        <>
          {edges.map(([i, j]) => (
            <line
              key={i + "-" + j}
              x1={points[i][0]}
              y1={points[i][1]}
              x2={points[j][0]}
              y2={points[j][1]}
              stroke="currentColor"
            />
          ))}
          {points.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={6} />
          ))}
        </>
      );
      caption = `${a} vértices · até ${b} arestas · graus ${degrees.join(" + ")} = ${2 * edges.length} · ${edges.length} arestas`;
      task =
        "As conexões são adicionadas aos pares de vértices sem repetição. Mude o limite e confira por que a soma dos graus continua par.";
      break;
    }
    case "binary": {
      min = 1;
      max = 8;
      left = "Expoente de 2";
      right = "Rodadas";
      const count = 2 ** a,
        remaining = 2 ** Math.max(0, a - b);
      drawing = (
        <>
          {Array.from({ length: count }, (_, i) => (
            <rect
              key={i}
              x={16 + (i % 16) * 18}
              y={10 + Math.floor(i / 16) * 11}
              width="15"
              height="9"
              opacity={i < remaining ? 1 : 0.18}
            />
          ))}
        </>
      );
      caption = `2^${a} = ${count} candidatos · após até ${b} rodadas restam ${remaining} · ${a} divisões até 1`;
      task =
        "Cada resposta elimina metade das opções até restar uma. Dobre o número inicial de candidatos e conte quantas rodadas adicionais são necessárias.";
      break;
    }
    case "power": {
      min = 1;
      max = 12;
      left = "Argumento em passos de 30°";
      right = "Expoente";
      const angle = (a * Math.PI) / 6;
      drawing = (
        <>
          {axis}
          <circle cx="160" cy="100" r="80" fill="none" stroke="currentColor" />
          {[1, b].map((k, i) => (
            <path
              key={i}
              d={`M160 100l${80 * Math.cos(k * angle)} ${-80 * Math.sin(k * angle)}`}
              stroke="currentColor"
              strokeWidth={i ? 2 : 5}
              opacity={i ? 1 : 0.4}
            />
          ))}
        </>
      );
      caption = `|z| = 1 · argumento ${a * 30}° · z^${b} tem argumento ${(a * b * 30) % 360}° módulo 360°`;
      task =
        "A linha clara representa z. Eleve-o a potências inteiras e conte os giros até o resultado voltar ao eixo real positivo.";
      break;
    }
    case "tank": {
      min = 1;
      max = 10;
      left = "Entrada (L/min)";
      right = "Tempo (min)";
      const amount = 14 + (a - 2) * b;
      drawing = (
        <>
          <rect
            x="90"
            y="16"
            width="140"
            height="170"
            stroke="currentColor"
            fill="none"
          />
          <rect
            x="90"
            y={186 - 1.7 * amount}
            height={1.7 * amount}
            width="140"
            fillOpacity=".35"
          />
        </>
      );
      caption = `14 + (${a} − 2) × ${b} = ${amount} L`;
      task =
        "O tanque de 100 L perde dois litros por minuto. Ajuste a entrada para manter o nível constante e depois teste o efeito do tempo.";
      break;
    }

    case "fraction": {
      min = 1;
      max = 10;
      left = "Numerador";
      right = "Denominador";
      const rows = Math.ceil(a / b),
        h = 150 / rows;
      drawing = Array.from({ length: rows * b }, (_, i) => (
        <rect
          key={i}
          x={12 + ((i % b) * 296) / b}
          y={20 + Math.floor(i / b) * h}
          height={h - 3}
          width={296 / b - 1}
          opacity={i < a ? 1 : 0.17}
        />
      ));
      caption =
        a +
        "/" +
        b +
        " ≈ " +
        num(a / b) +
        " ≈ " +
        num((100 * a) / b) +
        "% · dobro dos termos " +
        2 * a +
        "/" +
        2 * b;
      task =
        "Cada faixa é um inteiro. Faça o numerador ultrapassar o denominador e conte quantas faixas ficam completas.";
      break;
    }
    case "point":
    case "reflection": {
      drawing = (
        <>
          {axis}
          <path
            d={`M160 100H${x}V${y}Z`}
            fillOpacity=".12"
            stroke="currentColor"
          />
          {dot(a, b)}
          {mode === "reflection" ? (
            <>
              <line
                x1={x}
                x2={x}
                y1={y}
                y2={200 - y}
                stroke="currentColor"
                strokeDasharray="3 4"
              />
              {dot(a, -b)}
            </>
          ) : (
            dot(a / 2, b / 2)
          )}
        </>
      );
      caption =
        `P = (${a}, ${b}) · ` +
        (mode === "reflection"
          ? `reflexo no eixo real (horizontal) = (${a}, ${-b})`
          : `ponto médio de OP = (${num(a / 2)}; ${num(b / 2)}) · OP = √${a * a + b * b} ≈ ${num(Math.hypot(a, b))}`);
      task =
        "Os dois eixos usam a mesma escala. Troque o sinal da ordenada e observe a posição de P em relação à origem.";
      break;
    }
    case "line":
    case "quadratic": {
      left = mode === "line" ? "Inclinação" : "Coeficiente de x²";
      right = "Deslocamento vertical";
      const f = (v: number) => a * (mode === "line" ? v : v * v) + b;
      drawing = (
        <>
          {axis}
          <polyline
            points={Array.from({ length: 301 }, (_, i) =>
              [10 + i, 100 - 16 * f((i - 150) / 16)].join(","),
            ).join(" ")}
            stroke="currentColor"
            strokeWidth={3}
            fill="none"
          />
          {dot(0, b)}
        </>
      );
      caption =
        `y = ${a}${mode === "line" ? "x" : "x²"} + (${b}) · f(0) = ${b} · f(1) = ${f(1)}` +
        (a === 0 ? " · função constante" : "");
      task =
        "Mude o primeiro coeficiente e observe o ponto em x = 0. Depois desloque o gráfico para baixo.";
      break;
    }
    case "triangle": {
      min = 1;
      max = 10;
      left = "Cateto horizontal";
      right = "Cateto vertical";
      drawing = (
        <path
          d={`M40 176h${a * 16}v-${b * 16}Z M${40 + a * 16 - 9} 176v-9h9`}
          stroke="currentColor"
          strokeWidth={2}
          fillOpacity=".2"
        />
      );
      caption = `Área = ${a} × ${b} / 2 = ${num((a * b) / 2)} · hipotenusa = √${a * a + b * b} ≈ ${num(Math.hypot(a, b))} · tangente do ângulo à esquerda = ${a ? num(b / a) : ""}`;
      task =
        "Experimente catetos iguais e depois duplique só a altura. Compare a área e o comprimento da hipotenusa.";
      break;
    }
    case "circle": {
      min = 1;
      left = "Raio";
      right = "Abscissa do centro";
      drawing = (
        <>
          {axis}
          <circle
            cx={160 + 16 * b}
            cy={100}
            r={16 * a}
            stroke="currentColor"
            fillOpacity=".18"
          />
          {dot(b, 0)}
          <path d={`M${160 + 16 * b} 100v-${16 * a}`} stroke="currentColor" />
        </>
      );
      caption = `(x − ${b})² + y² = ${a * a} · comprimento = ${2 * a}π · área = ${a * a}π`;
      task =
        "Desloque o centro sem mudar o raio. Depois dobre o raio e observe o que acontece com a área.";
      break;
    }
    case "trig": {
      min = 0;
      max = 12;
      left = "Passos de 30°";
      right = "Módulo";
      const angle = (a * Math.PI) / 6,
        r = b * 7,
        X = r * Math.cos(angle),
        Y = r * Math.sin(angle);
      drawing = (
        <>
          {axis}
          <circle cx="160" cy="100" r={r} stroke="currentColor" fill="none" />
          <path
            d={`M160 100l${X} ${-Y}v${Y}Z`}
            fillOpacity=".22"
            stroke="currentColor"
          />
          <circle cx={160 + X} cy={100 - Y} r="5" />
        </>
      );
      caption =
        `${a * 30}° · cos ≈ ${num(Math.cos(angle))} · sen ≈ ${num(Math.sin(angle))} · projeções (${num(X / 7)}; ${num(Y / 7)})` +
        (b === 0 ? " · o vetor nulo não tem argumento" : "");
      task =
        "Fixe o módulo em 1. Avance de 30° em 30° e acompanhe os sinais das duas projeções.";
      break;
    }
    case "stats": {
      min = 0;
      max = 10;
      left = "Primeira observação";
      right = "Segunda observação";
      const values = [a, b, 5],
        m = (a + b + 5) / 3,
        v = values.reduce((s, n) => s + (n - m) ** 2, 0) / 3;
      drawing = (
        <>
          {values.map((n, i) => (
            <g key={i}>
              <rect
                x={45 + 85 * i}
                y={180 - n * 15}
                width="55"
                height={n * 15}
                opacity=".6"
              />
              <text x={72 + 85 * i} y={172 - n * 15} textAnchor="middle">
                {n}
              </text>
            </g>
          ))}
          <line
            x1="14"
            x2="306"
            y1={180 - m * 15}
            y2={180 - m * 15}
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray="6 3"
          />
        </>
      );
      caption = `Média = (${a} + ${b} + 5) / 3 ≈ ${num(m)} · mediana = ${values.sort((u, w) => u - w)[1]} · variância populacional ≈ ${num(v)} · desvio ≈ ${num(Math.sqrt(v))}`;
      task =
        "A linha tracejada representa a média. Faça os três valores coincidirem e observe a dispersão.";
      break;
    }
    case "chance": {
      min = 1;
      max = 10;
      left = "Fichas cheias";
      right = "Fichas vazadas";
      drawing = Array.from({ length: a + b }, (_, i) => (
        <circle
          key={i}
          cx={25 + 30 * (i % 10)}
          cy={70 + 55 * Math.floor(i / 10)}
          r={10}
          stroke="currentColor"
          fillOpacity={i < a ? 1 : 0}
        />
      ));
      caption = `P(cheia) = ${a}/${a + b} · P(duas cheias sem reposição) = ${a * (a - 1)}/${(a + b) * (a + b - 1)}`;
      task =
        "Sorteie mentalmente duas fichas sem reposição. Reduza o número de fichas cheias a uma.";
      break;
    }
    case "position": {
      min = 0;
      max = 9;
      left = "Centenas";
      right = "Dezenas";
      drawing = [a, b, 7].map((n, i) => (
        <g key={i}>
          <text x={60 + 100 * i} y="86" textAnchor="middle" fontSize="52">
            {n}
          </text>
          <text x={60 + 100 * i} y="132" textAnchor="middle">
            {n} × {10 ** (2 - i)}
          </text>
        </g>
      ));
      caption = `${100 * a + 10 * b + 7} = ${100 * a} + ${10 * b} + 7`;
      task =
        "Coloque o mesmo algarismo nas centenas e dezenas. Depois zere a casa central.";
      break;
    }
    case "matrix": {
      left = "Entrada da primeira linha";
      right = "Entrada da segunda linha";
      const d = a * b - 1;
      drawing = (
        <>
          <path
            d="M100 25H85V175H100M220 25H235V175H220"
            stroke="currentColor"
            fill="none"
            strokeWidth="3"
          />
          {[a, 1, 1, b].map((n, i) => (
            <text
              key={i}
              x={115 + 76 * (i % 2)}
              y={75 + 75 * Math.floor(i / 2)}
              fontSize="28"
            >
              {n}
            </text>
          ))}
        </>
      );
      caption = `Determinante = ${a} × ${b} − 1 = ${d} · ${d ? "inversível" : "sem inversa"}`;
      task =
        "Faça as linhas coincidirem e observe o determinante. Depois altere apenas a diagonal.";
      break;
    }
  }
  const slider = (name: string, value: number, set: (v: number) => void) => (
    <label>
      {name} · {value}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
  return (
    <section className="box explorer" aria-label="Modelo matemático">
      <h3>Experimente</h3>
      <p>{task}</p>
      <svg
        role="img"
        aria-label={caption}
        viewBox="0 0 320 200"
        fill="currentColor"
      >
        {drawing}
      </svg>
      {slider(left, a, A)}
      {slider(right, b, B)}
      <p aria-live="polite">{caption}</p>
      <button
        type="button"
        onClick={() => {
          A(3);
          B(4);
        }}
      >
        Reiniciar visualização
      </button>
    </section>
  );
}
