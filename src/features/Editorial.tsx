import { staticPilot } from "../config";
import { useLocation } from "react-router-dom";
import "katex/dist/katex.min.css";
import katex from "katex";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { api, current } from "../services/api";
import Diagram from "./EditorialDiagram";

type Outcome = "correct" | "incorrect" | "review";
type Feedback = {
  outcome: Outcome;
  answer: string;
  solution: string;
  rubric?: string[];
};
type Question = {
  id: string;
  prompt: string;
  type: string;
  difficulty: string;
};
type Graphic =
  | { type: "image"; src: string; alt: string; caption: string }
  | { type: "text"; content: string; alt: string };
type Topic = {
  title: string;
  introduction: string;
  theory: string;
  summary: string;
  prerequisites: string[];
  objectives: string[];
  definitions: string[];
  properties: string[];
  formulas: string[];
  demonstrations: string[];
  applications: string[];
  common_errors: string[];
  strategies: string[];
  references: string[];
  graphics: Graphic[];
  examples: (Question & Pick<Feedback, "answer" | "solution">)[];
  exercises: Question[];
  assessment: Question[];
  progress: Record<string, Outcome>;
};

function readProgress(key: string): Record<string, Outcome> {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

const messages: Record<Outcome, string> = {
  correct: "Resposta correta.",
  incorrect: "Revise o cálculo.",
  review: "Compare com a resolução. Este item requer revisão.",
};

function Questions({
  topic,
  title,
  questions,
  progress,
  save,
}: {
  topic: string;
  title: string;
  questions: Question[];
  progress: Record<string, Outcome>;
  save: (id: string, outcome: Outcome) => void;
}) {
  const label = useId();
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (staticPilot)
    return (
      <details className="box">
        <summary>
          {title} · {questions.length} questões
        </summary>
        <p>
          Resolva no caderno. Esta edição é para estudo sem correção automática.
        </p>
        <ol>
          {questions.map((q, i) => (
            <li key={i}>{q.prompt}</li>
          ))}
        </ol>
      </details>
    );
  const item = questions[index];
  return (
    <details className="box">
      <summary>
        {title} · {questions.filter((q) => progress[q.id]).length}/
        {questions.length} enviadas
      </summary>
      <label htmlFor={label}>Questão</label>
      <select
        id={label}
        disabled={pending}
        value={index}
        onChange={(e) => {
          setIndex(Number(e.target.value));
          setAnswer("");
          setFeedback(undefined);
          setError("");
        }}
      >
        {questions.map((q, i) => (
          <option key={q.id} value={i}>
            {i + 1}
            {progress[q.id] ? " · enviada" : ""}
          </option>
        ))}
      </select>
      <p>{item.prompt}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!answer.trim()) {
            setError("Escreva sua resposta.");
            return;
          }
          setError("");
          setPending(true);
          try {
            const response = await api<Feedback>(
              "course/editorial-answer?id=" + topic,
              { item: item.id, answer },
            );
            setFeedback(response);
            save(item.id, response.outcome);
          } catch {
            setError("Não foi possível enviar. Tente novamente.");
          } finally {
            setPending(false);
          }
        }}
      >
        <label>
          Resposta
          <textarea
            required
            maxLength={1500}
            value={answer}
            disabled={pending}
            onChange={(e) => setAnswer(e.target.value)}
          />
        </label>
        <button disabled={pending}>
          {pending ? "Enviando…" : "Enviar resposta"}
        </button>
      </form>
      <p role="status">{error || (feedback && messages[feedback.outcome])}</p>
      {feedback && (
        <div className="box">
          <p>
            <strong>Resposta de referência</strong> · {feedback.answer}
          </p>
          <p>{feedback.solution}</p>
          {feedback.rubric && (
            <ul>
              {feedback.rubric.map((criterion, i) => (
                <li key={i}>{criterion}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </details>
  );
}

const sections = [
  ["Objetivos", "objectives"],
  ["Definições", "definitions"],
  ["Propriedades", "properties"],
  ["Fórmulas e relações", "formulas"],
  ["Demonstrações", "demonstrations"],
  ["Aplicações", "applications"],
  ["Erros comuns", "common_errors"],
  ["Estratégias", "strategies"],
  ["Referências", "references"],
] as const;

export default function Editorial({ id }: { id: string }) {
  const [topic, setTopic] = useState<Topic>();
  const [progress, setProgress] = useState<Record<string, Outcome>>({});
  const [error, setError] = useState(false);
  const uid = current?.uid;
  const key = "trilhume-editorial:" + id;
  useEffect(() => {
    let active = true;
    const request: Promise<Topic> = staticPilot
      ? fetch(import.meta.env.BASE_URL + "aulas/" + id + ".json").then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        })
      : api<Topic>("course/editorial?id=" + id);
    request
      .then((t) => {
        if (!active) return;
        setTopic(t);
        setProgress(uid ? t.progress : readProgress(key));
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [id, key, uid]);
  if (error)
    return (
      <p role="alert">
        Não foi possível carregar o tópico. Atualize a página para tentar
        novamente.
      </p>
    );
  if (!topic) return <p role="status">Carregando tópico…</p>;
  function save(item: string, outcome: Outcome) {
    const next = { ...progress, [item]: outcome };
    setProgress(next);
    if (!uid) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* O progresso segue disponível durante a visita. */
      }
    }
  }
  return (
    <section aria-label={"Estudo de " + topic.title}>
      {staticPilot && (
        <>
          <p>Material em revisão</p>
          <h1>{topic.title}</h1>
        </>
      )}
      <p>{topic.introduction}</p>
      <h3>Teoria</h3>
      <p>{topic.theory}</p>
      {topic.prerequisites.length > 0 && (
        <p>
          Pré-requisitos ·{" "}
          {topic.prerequisites.map((ref) => {
            const match = ref.match(/^([1-36789]-\d+)(?:t(\d+))?$/);
            if (!match) return <span key={ref}>{ref} </span>;
            return (
              <Link
                className="line"
                key={ref}
                to={
                  "/curso/" + match[1] + (match[2] ? "?topico=" + match[2] : "")
                }
              >
                {match[2]
                  ? `Tópico ${match[2]} do módulo ${match[1]}`
                  : `Módulo ${match[1]}`}
              </Link>
            );
          })}
        </p>
      )}
      {topic.graphics.map((g, i) =>
        g.type === "text" ? (
          <p key={i}>{g.content}</p>
        ) : (
          <TopicFigure key={g.src} id={id} graphic={g} />
        ),
      )}
      {sections.map(
        ([title, field]) =>
          topic[field].length > 0 && (
            <details key={field}>
              <summary>{title}</summary>
              <ul>
                {topic[field].map((value, i) => (
                  <li key={i}>
                    {field === "formulas" && /\\[a-z]{2,}/i.test(value) ? (
                      <span
                        dangerouslySetInnerHTML={{
                          __html: katex.renderToString(value, {
                            trust: false,
                            throwOnError: false,
                          }),
                        }}
                      />
                    ) : (
                      value
                    )}
                  </li>
                ))}
              </ul>
            </details>
          ),
      )}
      <details>
        <summary>Exemplos resolvidos · {topic.examples.length}</summary>
        <ol>
          {topic.examples.map((item) => (
            <li key={item.id}>
              <p>
                <strong>{item.prompt}</strong>
              </p>
              <p>{item.solution}</p>
              <p>Resposta · {item.answer}</p>
            </li>
          ))}
        </ol>
      </details>
      <h3>Resumo do tópico</h3>
      <p>{topic.summary}</p>
      <Questions
        topic={id}
        title="Prática do tópico"
        questions={topic.exercises}
        progress={progress}
        save={save}
      />
      <Exam
        topic={id}
        questions={topic.assessment}
        save={(results) => {
          const next = {
            ...progress,
            ...Object.fromEntries(results.map((r) => [r.item, r.outcome])),
          };
          setProgress(next);
          if (!uid)
            try {
              localStorage.setItem(key, JSON.stringify(next));
            } catch {
              setError(true);
            }
        }}
      />
    </section>
  );
}

export function PublicLesson({ moduleId }: { moduleId?: string }) {
  const position =
    new URLSearchParams(useLocation().search).get("topico") || "1";
  return (
    <article>
      <h1>Acesso ao curso</h1>
      <p>
        Módulo {moduleId} · Tópico {position}
      </p>
      <p>
        Esta edição oferece o catálogo e a demonstração. As aulas completas
        exigem o servidor de estudos.
      </p>
      <Link to="/matematica">Biblioteca</Link> ·{" "}
      <Link to="/aula/1">Ver aula demonstrativa</Link>
    </article>
  );
}

function TopicFigure({
  id,
  graphic,
}: {
  id: string;
  graphic: Extract<Graphic, { type: "image" }>;
}) {
  const name = graphic.src.slice(8);
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true,
      url = "";
    async function load() {
      const token = await current?.getIdToken();
      const res = await fetch(
        "/api/course/asset?" + new URLSearchParams({ id, name }),
        {
          headers: token ? { Authorization: "Bearer " + token } : {},
          cache: "no-store",
        },
      );
      if (!res.ok) throw Error();
      const blob = await res.blob();
      if (live) {
        url = URL.createObjectURL(blob);
        setSrc(url);
      }
    }
    load().catch(() => {
      if (live) setSrc("");
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, name]);
  return (
    <>
      <figure className="box">
        {src ? (
          <img loading="lazy" alt={graphic.alt} src={src} />
        ) : (
          <p>{graphic.alt}</p>
        )}
        <figcaption>
          {graphic.caption}{" "}
          {src && (
            <a href={src} target="_blank" rel="noreferrer">
              Ampliar imagem
            </a>
          )}
        </figcaption>
      </figure>
      <Diagram filename={name} />
    </>
  );
}

function Exam({
  topic,
  questions,
  save,
}: {
  topic: string;
  questions: Question[];
  save: (results: (Feedback & { item: string })[]) => void;
}) {
  const [results, setResults] = useState<(Feedback & { item: string })[]>([]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <details className="box">
      <summary>Avaliação do tópico · {questions.length} questões</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setBusy(true);
          setError("");
          try {
            const data = await api<(Feedback & { item: string })[]>(
              "course/exam?id=" + topic,
              questions.map((q) => ({ item: q.id, answer: form.get(q.id) })),
            );
            setResults(data);
            save(data);
          } catch {
            setError("Confira todas as respostas e tente enviar novamente.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {questions.map((q, i) => (
          <section key={q.id}>
            <label>
              {i + 1}. {q.prompt}
              <textarea
                name={q.id}
                required
                maxLength={1500}
                disabled={busy || !!results.length}
              />
            </label>
            {results[i] && (
              <div>
                <strong>{messages[results[i].outcome]}</strong>
                <p>Resposta de referência · {results[i].answer}</p>
                <p>{results[i].solution}</p>
                {results[i].rubric?.map((c) => (
                  <p key={c}>{c}</p>
                ))}
              </div>
            )}
          </section>
        ))}
        {results.length ? (
          <p role="status">
            Entrega concluída ·{" "}
            {results.filter((r) => r.outcome === "correct").length} acertos ·{" "}
            {results.filter((r) => r.outcome === "review").length} para revisão
          </p>
        ) : (
          <button disabled={busy}>Entregar avaliação</button>
        )}
        <p role="alert">{error}</p>
      </form>
    </details>
  );
}
