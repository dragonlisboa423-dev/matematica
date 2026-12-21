import Editorial from "./Editorial";
import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import katex from "katex";
import "katex/dist/katex.min.css";
import { api, current } from "../services/api";
import { fold } from "../services/catalog";
import { BarChart3, BookOpen, Star, RotateCcw } from "lucide-react";
type Lesson = {
  sections?: [string, string][];
  id: string;
  title: string;
  objective: string;
  summary: string;
  year: number;
  unit: string;
  topics: string[];
  editorial?: boolean;
  formula: string;
  theory: string;
  example: string;
  mistake: string;
  minutes: number;
  level: string;
  prerequisite: string;
  quantity: number;
  stage: string;
};
type Note = {
  note: string;
  goal: number;
  completed: boolean;
  favorite: boolean;
  last: number;
};
type Task = {
  format?: "choice" | "boolean" | "number";
  lesson: string;
  slot: number;
  seed: number;
};
type Attempt = Task & {
  correct: boolean;
  answer: string;
  expected: number | string;
  solution: string;
  prompt: string;
  at: number;
};
type Records = { notes: Record<string, Note>; attempts: Attempt[] };
const blank: Note = {
  note: "",
  goal: 3,
  completed: false,
  favorite: false,
  last: 0,
};
const key = "trilhume-study-v1";
const years = [6, 7, 8, 9, 1, 2, 3];
const label = (y: number) => y + "º " + (y < 4 ? "EM" : "EF");
const percent = (a: Attempt[]) =>
  a.length
    ? Math.round((100 * a.filter((t) => t.correct).length) / a.length) + "%"
    : "Sem tentativas";
export function status(
  note: Note | undefined,
  answers: Attempt[],
  now: number,
) {
  const recent = answers.slice(0, 5);
  const good = recent.filter((a) => a.correct);
  const strong =
    new Set(
      good
        .filter((a) => a.slot > 0 && a.format !== "boolean")
        .map((a) => a.slot),
    ).size >= 2 &&
    new Set(good.map((a) => a.slot || "g" + a.seed)).size >= 3 &&
    good.length / recent.length >= 0.8;
  const due =
    recent[0]?.at + (strong ? 7 : good.length >= 2 ? 3 : 1) * 86400000;
  if (
    recent.length &&
    recent.filter((a) => !a.correct).length >= 2 &&
    !recent[0].correct
  )
    return "Com dificuldade";
  if (due <= now) return "Em revisão";
  if (strong) return "Dominado";
  if (note?.completed) return "Concluído";
  return note?.last || answers.length ? "Em andamento" : "Não iniciado";
}
const taskFor = (l: Lesson, slot: number): Task => ({
  lesson: l.id,
  slot,
  seed: Math.floor(Math.random() * 343),
});
function Round({
  tasks,
  all,
  save,
  close,
}: {
  tasks: Task[];
  all: Lesson[];
  save: (a: Attempt) => void;
  close: () => void;
}) {
  const [index, I] = useState(0),
    [data, D] = useState<{
      prompt: string;
      hint?: string;
      options?: number[];
    }>(),
    [input, V] = useState(""),
    [results, R] = useState<Attempt[]>([]),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [retry, T] = useState(0);
  const start = useRef(performance.now()),
    elapsed = useRef(0),
    task = tasks[index],
    feedback = results[index];
  useEffect(() => {
    if (!task) return;
    let live = true;
    E("");
    api<{ prompt: string; hint?: string; options?: number[] }>(
      "course/task",
      task,
    )
      .then((d) => {
        if (live) D(d);
      })
      .catch(() => {
        if (live) E("Falha ao carregar a questão.");
      });
    return () => {
      live = false;
    };
  }, [task, retry]);
  if (!task) {
    const n = results.filter((r) => r.correct).length;
    return (
      <section className="box">
        <h2>Resultado · {percent(results)}</h2>
        <p>
          {n} acertos · {results.length - n} erros ·{" "}
          {Math.round(elapsed.current / 1000)} s
        </p>
        {all
          .filter((l) => results.some((t) => t.lesson === l.id))
          .map((l) => {
            const group = results.filter((t) => t.lesson === l.id);
            return (
              <details key={l.id}>
                <summary>
                  {l.title} · {percent(group)}
                </summary>
                {group.map((t, i) => (
                  <p key={i}>
                    {t.prompt} · Sua resposta {t.answer} · {t.solution}{" "}
                    Resultado {t.expected}
                  </p>
                ))}
                {group.some((t) => !t.correct) && (
                  <p>
                    Retome{" "}
                    {l.prerequisite && (
                      <Link to={"/curso/" + l.prerequisite}>
                        o pré-requisito
                      </Link>
                    )}{" "}
                    e refaça a prática em{" "}
                    <Link to={"/curso/" + l.id}>{l.title}</Link>.
                  </p>
                )}
              </details>
            );
          })}
        <button onClick={close}>Voltar aos estudos</button>
      </section>
    );
  }
  const l = all.find((l) => l.id === task.lesson)!;
  async function submit() {
    if (busy) return;
    if (feedback) {
      I(index + 1);
      D(undefined);
      V("");
      E("");
      return;
    }
    B(true);
    E("");
    try {
      const a = await api<Attempt>("course/task", { ...task, answer: input });
      elapsed.current = performance.now() - start.current;
      R([...results, a]);
      save(a);
    } catch {
      E(
        "Confira a conexão e use número decimal ou fração com denominador diferente de zero.",
      );
    } finally {
      B(false);
    }
  }
  return (
    <form
      className="box"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <small>
        {l.id === "6-1" && task.slot > 0
          ? (task.slot <= 10
              ? "Básico"
              : task.slot <= 20
                ? "Intermediário"
                : task.slot <= 30
                  ? "Avançado"
                  : task.slot <= 35
                    ? "Cotidiano"
                    : "Desafio") + " · "
          : ""}
        {index + 1} de {tasks.length} · {l.title}
      </small>
      {data && (
        <>
          <h3>{data.prompt}</h3>
          {data.options || task.format === "boolean" ? (
            <fieldset disabled={!!feedback}>
              <legend>Selecione uma opção</legend>
              {(data.options || ["Verdadeiro", "Falso"]).map((v) => (
                <label key={v}>
                  <input
                    type="radio"
                    name="resposta"
                    value={v}
                    required
                    checked={input === String(v)}
                    onChange={(e) => V(e.target.value)}
                  />{" "}
                  {v}
                </label>
              ))}
            </fieldset>
          ) : (
            <label>
              Resposta numérica ou fração
              <input
                required
                maxLength={50}
                readOnly={!!feedback}
                value={input}
                onChange={(e) => V(e.target.value)}
              />
            </label>
          )}
          {!feedback && (
            <>
              <details>
                <summary>Dica inicial</summary>
                {data.hint || l.mistake}
              </details>
              <details>
                <summary>Rever a estratégia</summary>
                {l.theory}
              </details>
            </>
          )}
          <output aria-live="polite">
            {feedback && (
              <>
                <b>{feedback.correct ? "Correto!" : "Revise o raciocínio."}</b>{" "}
                {feedback.solution} Resultado esperado {feedback.expected}.
              </>
            )}
          </output>
          <button disabled={busy} className="primary">
            {feedback
              ? index + 1 === tasks.length
                ? "Ver relatório"
                : "Continuar"
              : "Enviar resposta"}
          </button>
        </>
      )}
      {error && (
        <p role="alert">
          {error}{" "}
          {!data && (
            <button
              type="button"
              onClick={() => {
                E("");
                T(retry + 1);
              }}
            >
              Tentar novamente
            </button>
          )}
        </p>
      )}
      <button type="button" onClick={close}>
        Encerrar
      </button>
    </form>
  );
}
export default function Course({
  id,
  account,
}: {
  id?: string;
  account: boolean;
}) {
  const loc = useLocation(),
    params = new URLSearchParams(loc.search);
  const [year, Y] = useState(
      Number(params.get("ano") || id?.split("-")[0] || 6),
    ),
    [q, Q] = useState(""),
    [level, L] = useState(""),
    [unit, U] = useState(""),
    [all, A] = useState<Lesson[]>([]),
    [reload, retry] = useState(0),
    [r, S] = useState<Records>({ notes: {}, attempts: [] }),
    [err, E] = useState(""),
    [tasks, T] = useState<Task[]>([]),
    [mode, M] = useState("Diagnóstico"),
    [page, P] = useState(1);
  const remote = !!(current?.emailVerified && account);
  const queue = useRef(Promise.resolve());
  const byId = (x: string) => all.find((l) => l.id === x);
  const lesson = id ? byId(id) : undefined;
  useEffect(() => {
    let live = true;
    E("");
    Promise.all([
      api<Lesson[]>("course/index"),
      id
        ? api<Lesson>("course/lesson?id=" + encodeURIComponent(id))
        : Promise.resolve(null),
      remote
        ? api<Records>("course/records")
        : Promise.resolve().then(() => {
            try {
              const data = JSON.parse(
                localStorage.getItem(key) || "null",
              ) as Records | null;
              if (data && (!data.notes || !Array.isArray(data.attempts)))
                throw Error();
              return data;
            } catch {
              throw Error(
                "Não foi possível ler o progresso local. Confira o armazenamento do navegador nas configurações.",
              );
            }
          }),
    ])
      .then(([a, detail, s]) => {
        if (!live) return;
        if (s) S(s);
        A(a.map((m) => (m.id === detail?.id ? { ...m, ...detail } : m)));
        if (!a.length) E("Nenhuma aula liberada neste ambiente.");
      })
      .catch((error) => {
        if (live) E(error.message);
      });
    return () => {
      live = false;
    };
  }, [remote, id, reload]);
  function update(next: Records) {
    S(next);
    if (!remote)
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        E("Armazenamento do navegador indisponível.");
      }
  }
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function write(l: Lesson, patch: Partial<Note>) {
    const data = {
      ...blank,
      ...r.notes[l.id],
      ...patch,
      last: patch.goal ? r.notes[l.id]?.last || 0 : Date.now(),
    };
    update({ ...r, notes: { ...r.notes, [l.id]: data } });
    if (remote) {
      const user = current;
      const flush = () => {
        queue.current = queue.current
          .then(async () => {
            if (current === user)
              await api("course/records", { lesson: l.id, data });
          })
          .catch(() => E("Não foi possível salvar as anotações na conta."));
      };
      if (lesson) {
        clearTimeout(pending.current);
        pending.current = setTimeout(flush, patch.note !== undefined ? 450 : 0);
      } else flush();
    }
  }
  useEffect(() => {
    if (lesson) write(lesson, {});
  }, [lesson]);
  const save = (a: Attempt) =>
    update({
      ...r,
      attempts: [{ ...a, at: Date.now() }, ...r.attempts].slice(0, 500),
    });
  const group = all.filter((l) => l.year === year);
  const history = (l: Lesson) => r.attempts.filter((t) => t.lesson === l.id);
  const state = (l: Lesson) => status(r.notes[l.id], history(l), Date.now());
  const linked = (l: Lesson) => (
    <Link className="line" key={l.id} to={"/curso/" + l.id}>
      <strong>{l.title}</strong>
      <small>
        {l.unit} · {state(l)} →
      </small>
    </Link>
  );
  if (!all.length)
    return err ? (
      <section>
        <h1>Curso de Matemática</h1>
        <p role="status">{err}</p>
        <button onClick={() => retry((n) => n + 1)}>
          Tentar carregar novamente
        </button>
        <p>O curso completo requer uma conta elegível e acesso vigente.</p>
        <div className="row">
          <Link to="/conta">Entrar</Link>
          <Link to="/planos">Consultar plano</Link>
          <Link to="/aula/1">Ver demonstração</Link>
        </div>
      </section>
    ) : (
      <p role="status">Abrindo o curso…</p>
    );
  if (tasks.length)
    return (
      <article>
        <h1>Prática orientada</h1>
        <p role="status">{err}</p>
        <Round tasks={tasks} all={all} save={save} close={() => T([])} />
      </article>
    );
  if (id && !lesson)
    return <Link to="/curso">Módulo indisponível · Voltar ao curso</Link>;
  if (lesson) {
    const l = lesson,
      n = r.notes[l.id] || blank,
      i = group.indexOf(l),
      pre = byId(l.prerequisite),
      position = Number(params.get("topico")),
      topic = l.topics[position - 1],
      editorialId = l.id + "t" + position;
    return (
      <article>
        <Link to={"/curso?ano=" + l.year}>
          Curso / {label(l.year)} / {l.unit}
        </Link>
        <p className="tag">
          {l.level} · {l.minutes} min estimados ·{" "}
          {l.stage === "PUBLISHED" ? "Publicado" : "Em revisão"}
        </p>
        <h1>{l.title}</h1>
        <p>
          <b>Objetivo</b> · {l.objective}
        </p>
        <p>
          {state(l)} · {percent(history(l))}
        </p>
        {topic && <h2>{topic}</h2>}
        <details open={l.editorial || undefined}>
          <summary>Assuntos deste módulo</summary>
          {l.topics.map((t, j) => (
            <Link
              className="line"
              key={t}
              aria-current={j + 1 === position ? "page" : undefined}
              to={"/curso/" + id + "?topico=" + (j + 1)}
            >
              {t}
            </Link>
          ))}
        </details>
        {topic && l.editorial && (
          <>
            <Editorial
              key={editorialId + (current?.uid ?? "")}
              id={editorialId}
            />
            <nav className="row" aria-label="Navegação entre tópicos">
              {position > 1 && (
                <Link to={"/curso/" + id + "?topico=" + (position - 1)}>
                  Tópico anterior
                </Link>
              )}
              {position < l.topics.length && (
                <Link to={"/curso/" + id + "?topico=" + (position + 1)}>
                  Próximo tópico
                </Link>
              )}
            </nav>
          </>
        )}
        {pre && (
          <p>
            Antes de começar · <Link to={"/curso/" + pre.id}>{pre.title}</Link>
          </p>
        )}
        <h2>Ideia central</h2>
        <p>{l.theory}</p>
        {l.sections?.map(([title, body]) => (
          <section key={title}>
            <h3>{title}</h3>
            <p>{body}</p>
          </section>
        ))}
        <div
          className="box overflow-x-auto"
          aria-label="Fórmula do módulo"
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(l.formula, {
              trust: false,
              throwOnError: false,
            }),
          }}
        />
        <h2>Exemplo resolvido</h2>
        <p>{l.example}</p>
        <h3>Como evitar erros</h3>
        <p>{l.mistake}</p>
        <h3>Para revisar</h3>
        <p>{l.summary}</p>
        <div className="row">
          <button
            className="primary"
            onClick={() =>
              T(
                Array.from({ length: Math.min(3, l.quantity) }, (_, i) =>
                  taskFor(l, i + 1),
                ),
              )
            }
          >
            Avaliar o módulo
          </button>
          {l.quantity > 3 && (
            <button
              onClick={() =>
                T(
                  Array.from({ length: l.quantity }, (_, j) =>
                    taskFor(l, j + 1),
                  ),
                )
              }
            >
              Banco completo · {l.quantity}
            </button>
          )}
          <button onClick={() => T([taskFor(l, 0)])}>Gerar questão</button>
          <button
            onClick={() =>
              T([
                { ...taskFor(l, 0), format: "choice" },
                { ...taskFor(l, 0), format: "boolean" },
              ])
            }
          >
            Escolha e verdadeiro ou falso
          </button>
          <Link to="/laboratorio">Laboratório</Link>
        </div>
        <label>
          Minhas anotações
          <textarea
            maxLength={1500}
            rows={3}
            value={n.note}
            onChange={(e) => write(l, { note: e.target.value })}
          />
        </label>
        <div className="row">
          <button onClick={() => write(l, { favorite: !n.favorite })}>
            <Star className="inline" size={17} />{" "}
            {n.favorite ? "Remover favorito" : "Favoritar"}
          </button>
          <button onClick={() => write(l, { completed: !n.completed })}>
            {n.completed ? "Reabrir leitura" : "Concluir leitura"}
          </button>
          {remote && (
            <button
              onClick={async () => {
                const reason = prompt(
                  "Descreva o erro sem dados pessoais (5 a 500 caracteres)",
                );
                if (reason)
                  try {
                    await api("course/report", { lesson: id, reason });
                    E("Relato enviado.");
                  } catch {
                    E("Falha ao enviar relato.");
                  }
              }}
            >
              Relatar erro
            </button>
          )}
        </div>
        <output>{err}</output>
        <nav className="row">
          {group[i - 1] && (
            <Link to={"/curso/" + group[i - 1].id}>← Anterior</Link>
          )}
          <Link
            to={
              group[i + 1] ? "/curso/" + group[i + 1].id : "/curso?ano=" + year
            }
          >
            {group[i + 1] ? "Próxima aula →" : "Revisar o ano"}
          </Link>
        </nav>
      </article>
    );
  }
  const units = [...new Set(group.map((l) => l.unit))];
  const eligible = group.filter((l) => !unit || unit === l.unit);
  const filtered = eligible.filter(
    (l) =>
      (!level || level === l.level) &&
      fold([l.title, l.formula, l.theory, ...l.topics].join(" ")).includes(
        fold(q),
      ),
  );
  const done = group.filter((l) => r.notes[l.id]?.completed).length;
  const last = all
    .filter((l) => r.notes[l.id]?.last)
    .sort((a, b) => r.notes[b.id].last - r.notes[a.id].last)[0];
  const errors = r.attempts.filter((a) => !a.correct && byId(a.lesson));
  const review = group.filter(
    (l) =>
      ["Em revisão", "Com dificuldade"].includes(state(l)) ||
      history(l)[0]?.correct === false,
  );
  const goal = r.notes[group[0]?.id]?.goal || 3;
  const week = r.attempts.filter(
    (t) => t.at > Date.now() - 604800000 && byId(t.lesson)?.year === year,
  ).length;
  const choose = () => {
    const match = mode.match(/^(Bimestre|Semestre) (\d)/);
    const part = match ? +match[2] - 1 : 0,
      total = match?.[1] === "Bimestre" ? 4 : 2;
    const selected = match
      ? group.slice(
          Math.floor((part * group.length) / total),
          Math.floor(((part + 1) * group.length) / total),
        )
      : mode === "Unidade"
        ? eligible
        : mode === "Cumulativa"
          ? all.filter((l) => r.notes[l.id]?.last)
          : mode === "ENEM"
            ? all.filter((l) =>
                [
                  "Modelagem",
                  "Finanças",
                  "Medidas",
                  "Estatística",
                  "Probabilidade",
                ].includes(l.unit),
              )
            : mode === "PAS"
              ? all.filter((l) => l.year < 4 && l.unit !== "Aprofundamento")
              : mode === "Vestibular"
                ? all.filter((l) => l.year < 4)
                : group;
    if (!selected.length) {
      E("Abra uma aula antes de iniciar a avaliação cumulativa.");
      return;
    }
    E("");
    T(
      selected.flatMap((l) =>
        mode === "Diagnóstico"
          ? [taskFor(l, 1)]
          : mode === "Anual" || mode === "Unidade"
            ? Array.from({ length: l.quantity }, (_, j) => taskFor(l, j + 1))
            : [taskFor(l, 0)],
      ),
    );
  };
  return (
    <>
      <p className="tag">Trilhume · Estudo guiado</p>
      <h1>Curso de Matemática</h1>
      <p>
        {remote
          ? "Progresso da conta"
          : "Visitante · Progresso neste navegador"}{" "}
        · Material autoral em revisão
      </p>
      {last && (
        <Link className="primary" to={"/curso/" + last.id}>
          Continuar · {last.title}
        </Link>
      )}
      <div className="row">
        {years.map((y) => (
          <button
            aria-pressed={y === year}
            className={y === year ? "primary" : ""}
            key={y}
            onClick={() => {
              Y(y);
              Q("");
              L("");
              U("");
            }}
          >
            {label(y)}
          </button>
        ))}
      </div>
      <p>
        {done} de {group.length} leituras concluídas ·{" "}
        {group.filter((l) => state(l) === "Dominado").length} módulos dominados
      </p>
      <progress value={done} max={group.length || 1} />
      <div className="row">
        <label>
          Meta semanal de respostas{" "}
          <input
            type="number"
            min="1"
            max="80"
            value={goal}
            onChange={(e) => {
              if (group[0] && e.target.validity.valid && e.target.value)
                write(group[0], { goal: +e.target.value });
            }}
          />
        </label>{" "}
        {week} de {goal} tentativas
      </div>
      <details>
        <summary>
          <BarChart3 className="inline" /> Desempenho por unidade
        </summary>
        {units.map((u) => (
          <p key={u}>
            {u} ·{" "}
            {percent(
              r.attempts.filter(
                (t) =>
                  byId(t.lesson)?.year === year && byId(t.lesson)?.unit === u,
              ),
            )}
          </p>
        ))}
      </details>
      <details>
        <summary>Favoritos e revisão espaçada</summary>
        {all.filter((l) => r.notes[l.id]?.favorite).map(linked)}
        <p>Retome após 1, 3 ou 7 dias conforme os acertos.</p>
        {review.length
          ? review.map(linked)
          : "Nenhuma revisão vencida neste ano."}
      </details>
      <details>
        <summary>
          <RotateCcw className="inline" size={18} /> Caderno de erros ·{" "}
          {errors.length}
        </summary>
        {errors.slice(0, page * 10).map((a, i) => (
          <div className="box" key={i}>
            {a.prompt}
            <p>
              Sua resposta {a.answer} · {a.solution} Resultado {a.expected}.
            </p>
            <button
              onClick={() =>
                T([
                  {
                    slot: a.slot,
                    seed: a.seed,
                    lesson: a.lesson,
                    format: a.format,
                  },
                ])
              }
            >
              Refazer
            </button>
          </div>
        ))}
        {errors.length > page * 10 && (
          <button onClick={() => P(page + 1)}>Mais erros</button>
        )}
      </details>
      <details>
        <summary>Histórico de respostas</summary>
        {r.attempts.slice(0, page * 10).map((a, i) => (
          <p key={i}>
            {new Date(a.at).toLocaleDateString("pt-BR")} · {a.prompt} ·{" "}
            {a.answer} · {a.correct ? "Acerto" : "Rever"}
          </p>
        ))}
        {r.attempts.length > page * 10 && (
          <button onClick={() => P(page + 1)}>Mostrar mais</button>
        )}
      </details>
      <h2>Próximo passo</h2>
      {(review.length ? review : group.filter((l) => state(l) !== "Dominado"))
        .slice(0, 2)
        .map(linked)}
      <div className="row">
        <select
          aria-label="Avaliação"
          value={mode}
          onChange={(e) => M(e.target.value)}
        >
          {[
            "Diagnóstico",
            "Unidade",
            "Cumulativa",
            "Bimestre 1",
            "Bimestre 2",
            "Bimestre 3",
            "Bimestre 4",
            "Semestre 1",
            "Semestre 2",
            "Anual",
            "ENEM",
            "PAS",
            "Vestibular",
          ].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <button onClick={choose} className="primary">
          Iniciar avaliação
        </button>
      </div>
      <p>
        Treinos autorais. Exames usam seleção temática própria, sem matriz
        certificada nem nota TRI. Para avaliar uma unidade, selecione-a abaixo.
      </p>
      <output>{err}</output>
      <h2>
        <BookOpen className="inline" /> Módulos de {label(year)}
      </h2>
      <div className="row">
        <input
          aria-label="Busca no curso"
          placeholder="Assunto ou fórmula"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <select
          aria-label="Unidade"
          value={unit}
          onChange={(e) => U(e.target.value)}
        >
          <option value="">Todas as unidades</option>
          {units.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <select
          aria-label="Nível"
          value={level}
          onChange={(e) => L(e.target.value)}
        >
          <option value="">Todos os níveis</option>
          {["Básico", "Intermediário", "Avançado"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {filtered.length ? filtered.map(linked) : "Sem resultados."}
    </>
  );
}
