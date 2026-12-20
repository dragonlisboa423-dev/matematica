import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import katex from "katex";
import "katex/dist/katex.min.css";
import { lessons, questions, check } from "../subjects/pilot";
import { topics, byId } from "../services/catalog";
import type { Progress } from "../config";
import { Balance } from "./Lab";
export type Store = { p: Progress; save: (data: Partial<Progress>) => void };
export function Quiz({
  start = 0,
  end = 12,
  p,
  save,
  exam = false,
}: Store & { start?: number; end?: number; exam?: boolean }) {
  const [i, I] = useState(start),
    [answer, A] = useState(""),
    [result, R] = useState<boolean>(),
    [points, P] = useState(0);
  if (i === end)
    return (
      <div className="box">
        Resultado final · {points} de {end - start} acertos.{" "}
        <button
          onClick={() => {
            I(start);
            P(0);
          }}
        >
          Refazer
        </button>
      </div>
    );
  return (
    <form
      className="box"
      onSubmit={(e) => {
        e.preventDefault();
        if (result !== undefined) {
          if (i === end - 1 && exam)
            save({ scores: [...p.scores, points].slice(-500) });
          I(i + 1);
          R(undefined);
          A("");
          return;
        }
        const ok = check(answer, i);
        R(ok);
        P(points + Number(ok));
        save({ answers: [...p.answers, ok].slice(-5000) });
      }}
    >
      <small>
        Questão {i + 1 - start} de {end - start}
      </small>
      <h3>{questions[i][0]}</h3>
      <div className="row">
        <input
          required
          aria-label="Resposta"
          placeholder="Resposta numérica"
          readOnly={result !== undefined}
          value={answer}
          onChange={(e) => A(e.target.value)}
        />
        <button className="primary">
          {result === undefined
            ? "Conferir"
            : i === end - 1
              ? "Ver resultado"
              : "Próxima"}
        </button>
      </div>
      <output>
        {result !== undefined &&
          (result ? "Correto! " : "Revise sua resposta. ") +
            questions[i][2] +
            " Resultado esperado: " +
            questions[i][1]}
      </output>
    </form>
  );
}
export function Cards() {
  const [i, I] = useState(0),
    [flip, F] = useState(false),
    cards = lessons.flatMap((l) => l.cards);
  return (
    <section className="box">
      <small>
        Cartão {i + 1} de {cards.length}
      </small>
      <h2>{cards[i][Number(flip)]}</h2>
      <div className="row">
        <button onClick={() => F(!flip)}>Virar cartão</button>
        <button
          onClick={() => {
            I((i + 1) % cards.length);
            F(false);
          }}
        >
          Próximo
        </button>
      </div>
    </section>
  );
}
export function Lesson({ id, p, save }: Store & { id: number }) {
  const l = lessons[id - 1],
    t = topics[id - 1];
  const [large, L] = useState(false);
  useEffect(() => {
    if (l && p.history[0] !== id)
      save({ history: [id, ...p.history.filter((v) => v !== id)] });
  }, [id, l, p.history, save]);
  if (!l) return <h1>Aula indisponível</h1>;
  const toggle = (key: "stars" | "done") =>
    save({
      [key]: p[key].includes(id)
        ? p[key].filter((v) => v !== id)
        : [...p[key], id],
    });
  return (
    <article style={{ fontSize: large ? "1.25rem" : "1.05rem" }}>
      <Link to={t.parent}>7º ano / Álgebra / Equações do primeiro grau</Link>
      <p className="tag">Piloto · Em revisão pedagógica · Aula {id} de 3</p>
      <h1>{t.title}</h1>
      <div className="row">
        <button onClick={() => toggle("stars")}>
          {p.stars.includes(id) ? "Remover favorito" : "Favoritar"}
        </button>
        <button onClick={() => L(!large)}>{large ? "A−" : "A+"}</button>
        <a href="#exemplos">Exemplos</a>
        <a href="#pratica">Prática</a>
      </div>
      <h2>Objetivo</h2>
      <p>{l.goal}</p>Antes de começar, veja{" "}
      <Link to={t.requires[0]}>{byId.get(t.requires[0])?.title}</Link>.
      <h2>Entenda a ideia</h2>
      <p>{l.intro}</p>
      <div
        className="box overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: katex.renderToString(l.formula) }}
      />
      <p>{l.rule}</p>
      {id === 1 && <Balance />}
      <h2 id="exemplos">Exemplos resolvidos</h2>
      {l.examples.map((x) => (
        <p key={x}>{x}</p>
      ))}
      <h2 id="pratica">Agora é com você</h2>
      <Quiz p={p} save={save} start={4 * (id - 1)} end={4 * id} />
      <p>
        Material original da Trilhume ·{" "}
        <Link to="/assistente">Dúvidas sobre a aula</Link>
      </p>
      <div className="row">
        {id > 1 && <Link to={"/aula/" + (id - 1)}>Anterior</Link>}
        <button className="primary" onClick={() => toggle("done")}>
          {p.done.includes(id) ? "Desmarcar conclusão" : "Concluir aula"}
        </button>
        <Link to={id < 3 ? "/aula/" + (id + 1) : "/simulados"}>
          {id < 3 ? "Próxima aula" : "Fazer simulado"} →
        </Link>
      </div>
    </article>
  );
}
