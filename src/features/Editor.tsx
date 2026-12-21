import Revision from "./Revision";
import "katex/dist/katex.min.css";
import Markdown from "react-markdown";
import math from "remark-math";
import gfm from "remark-gfm";
import katex from "rehype-katex";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { sections, type Material } from "../config";
import { nodes } from "../services/catalog";
import { api } from "../services/api";
import { Balance, Graph } from "./Lab";
function RecordView({ value }: { value: unknown }) {
  if (value === null || value === undefined) return <span>Sem medição</span>;
  if (Array.isArray(value))
    return value.length ? (
      <div>
        {value.map((v, i) => (
          <section key={i} className="box">
            <RecordView value={v} />
          </section>
        ))}
      </div>
    ) : (
      <p>Sem registros</p>
    );
  if (typeof value === "object")
    return (
      <dl className="metrics">
        {Object.entries(value).map(([key, v]) => (
          <div key={key}>
            <dt>{key.replaceAll("_", " ")}</dt>
            <dd>
              <RecordView value={v} />
            </dd>
          </div>
        ))}
      </dl>
    );
  return (
    <span>
      {typeof value === "number"
        ? value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })
        : String(value)}
    </span>
  );
}
function Preview({ m }: { m: Material }) {
  return (
    <article>
      <h2>{m.title}</h2>
      <Markdown
        remarkPlugins={[math, gfm]}
        rehypePlugins={[katex]}
        components={{
          img: ({ src, alt }) =>
            typeof src === "string" && /^\/images\/[\w.-]+$/.test(src) ? (
              <img src={src} alt={alt} />
            ) : null,
        }}
      >
        {m.body}
      </Markdown>
      {m.kind === "Laboratório" && (
        <>
          <Balance />
          <Graph />
        </>
      )}
    </article>
  );
}
export function Published({ id }: { id: string }) {
  const [children, C] = useState<Material[]>([]);
  const [m, set] = useState<Material>(),
    [error, E] = useState("");
  useEffect(() => {
    api<Material[]>("library")
      .then((rows) => C(rows.filter((r) => r.groupId === id)))
      .catch(() => C([]));
    api<Material>("material?id=" + encodeURIComponent(id))
      .then(set)
      .catch((e) => E(e.message));
  }, [id]);
  return m ? (
    <>
      <Preview m={m} />
      {children.map((child) => (
        <Link key={child.id} className="line" to={"/material/" + child.id}>
          {child.title} · {child.access}
        </Link>
      ))}
    </>
  ) : (
    <p>{error || "Carregando…"}</p>
  );
}
const initial: Material = {
  id: "",
  kind: "Aula",
  access: "PREMIUM",
  node: "/matematica",
  title: "",
  status: "DRAFT",
  position: 1,
  body: "",
};
type Results = {
  materials?: Material[];
  versions?: { snapshot: string; id: number }[];
};
export default function Admin({ page }: { page: string }) {
  const [data, D] = useState<Results>(),
    [message, M] = useState(""),
    [from, F] = useState(""),
    [to, T] = useState(""),
    [version, V] = useState(0),
    [m, S] = useState(initial);
  const route = "admin/" + page;
  const [stats, Stats] = useState<unknown>();
  useEffect(() => {
    if (page === "curriculo")
      api("course/stats")
        .then(Stats)
        .catch(() => M("Indicadores indisponíveis."));
  }, [page]);
  useEffect(() => {
    D(undefined);
    api<Results>(
      route +
        "?from=" +
        (from ? Date.parse(from) / 1000 : 0) +
        "&to=" +
        (to ? Date.parse(to) / 1000 + 86399 : ""),
    )
      .then(D)
      .catch((e) => M(e.message));
  }, [route, from, to, version]);
  async function change(action: string, target: string, data?: unknown) {
    const reason = prompt("Justificativa (mínimo de cinco caracteres)");
    if (
      !reason ||
      reason.trim().length < 5 ||
      !confirm(
        "Confirmar " +
          action +
          " · " +
          target +
          "? Para publicar, confirme a revisão humana do material.",
      )
    )
      return;
    try {
      await api(route, { action, target, reason, data, confirm: true });
      M("Alteração registrada.");
      V(version + 1);
    } catch (e) {
      M((e as Error).message);
    }
  }
  return (
    <>
      <h1>Administração Geral</h1>
      {page === "curriculo" && (
        <>
          <Revision />
          <TopicReview />
        </>
      )}
      {page === "curriculo" && (
        <details>
          <summary>Questões, relatos e lacunas por unidade</summary>
          <RecordView value={stats} />
        </details>
      )}
      <nav className="row">
        {sections.map((s) => (
          <Link to={"/administracao/" + s} key={s}>
            {s.replaceAll("-", " ")}
          </Link>
        ))}
      </nav>
      <h2>{page.replaceAll("-", " ")}</h2>
      {["visao-geral", "relatorios"].includes(page) && (
        <>
          <p>
            Cadastros, atividade, testes iniciados, IA e erros no período UTC.
            Demais totais acumulados.
          </p>
          <div className="row">
            <select
              aria-label="Período"
              onChange={(e) => {
                T("");
                F(
                  e.target.value === "ano"
                    ? new Date().getUTCFullYear() + "-01-01"
                    : e.target.value
                      ? new Date(Date.now() - (+e.target.value - 1) * 86400000)
                          .toISOString()
                          .slice(0, 10)
                      : "",
                );
              }}
            >
              {["", "1", "7", "30", "90", "ano"].map((x, i) => (
                <option key={x} value={x}>
                  {
                    [
                      "Tudo",
                      "Hoje",
                      "7 dias",
                      "30 dias",
                      "90 dias",
                      "Ano atual",
                    ][i]
                  }
                </option>
              ))}
            </select>
            <input
              type="date"
              aria-label="De"
              value={from}
              onChange={(e) => F(e.target.value)}
            />
            <input
              type="date"
              aria-label="Até"
              value={to}
              onChange={(e) => T(e.target.value)}
            />
          </div>
          <p>Sem medição de disponibilidade e custo.</p>
        </>
      )}
      <output>{message}</output>
      {page === "usuarios" && Array.isArray(data) ? (
        data.map((u) => (
          <details key={u.uid}>
            <summary>{u.nome || u.uid}</summary>
            <RecordView value={u} />
            <div className="row">
              {[
                "suspender",
                "reativar",
                "revogar",
                "cortesia",
                "remover",
                "autorizar",
              ].map((a) => (
                <button key={a} onClick={() => change(a, u.uid)}>
                  {a === "autorizar"
                    ? "Confirmar autorização verificada"
                    : a === "cortesia"
                      ? "Cortesia de 30 dias"
                      : a === "remover"
                        ? "Remover cortesia"
                        : a}
                </button>
              ))}
            </div>
          </details>
        ))
      ) : data?.materials ? (
        <>
          <div className="row">
            <button onClick={() => S(initial)}>Novo</button>
            {data.materials.map((v) => (
              <button key={v.id} onClick={() => S(v)}>
                {v.title} · {v.status}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change("salvar", m.id, m);
            }}
          >
            <label>
              Identificador
              <input
                required
                pattern="[a-z0-9_]+"
                value={m.id}
                onChange={(e) => S({ ...m, id: e.target.value })}
              />
            </label>
            <label>
              Título
              <input
                required
                value={m.title}
                onChange={(e) => S({ ...m, title: e.target.value })}
              />
            </label>
            <label>
              Agrupar em
              <select
                value={m.groupId || ""}
                onChange={(e) => S({ ...m, groupId: e.target.value })}
              >
                <option value="">Somente no nó curricular</option>
                {data.materials
                  .filter(
                    (v) =>
                      v.id !== m.id &&
                      [
                        "Categoria",
                        "Unidade",
                        "Conteúdo",
                        "Subconteúdo",
                      ].includes(v.kind),
                  )
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Posição
              <input
                type="number"
                value={m.position}
                onChange={(e) => S({ ...m, position: +e.target.value })}
              />
            </label>
            {Object.entries({
              node: nodes.map((n) => n.id),
              kind: [
                "Categoria",
                "Unidade",
                "Conteúdo",
                "Subconteúdo",
                "Aula",
                "Exercício",
                "Flashcard",
                "Simulado",
                "Laboratório",
              ],
              access: ["FREE", "PREMIUM"],
              status: [
                "DRAFT",
                "AWAITING_REVIEW",
                "REVISION_REQUIRED",
                "APPROVED",
                "PUBLISHED",
                "ARCHIVED",
              ],
            }).map(([k, opts]) => (
              <label key={k}>
                {k}
                <select
                  value={m[k as keyof Material]}
                  onChange={(e) => S({ ...m, [k]: e.target.value })}
                >
                  {opts.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Markdown · fórmulas entre $ · imagens em /images/
              <textarea
                rows={10}
                required
                value={m.body}
                onChange={(e) => S({ ...m, body: e.target.value })}
              />
            </label>
            <h3>Pré-visualização</h3>
            <Preview m={m} />
            <button>Salvar versão</button>
          </form>
          {data.versions
            ?.filter((v) => JSON.parse(v.snapshot).id === m.id)
            .map((v) => (
              <button key={v.id} onClick={() => S(JSON.parse(v.snapshot))}>
                Reabrir versão {v.id}
              </button>
            ))}
        </>
      ) : (
        data && <RecordView value={data} />
      )}
      {page === "inteligencia-artificial" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            change("ia", "ia", {
              provider: f.get("provider"),
              model: f.get("model"),
              daily: Number(f.get("daily")),
              monthly: Number(f.get("monthly")),
              budget: Number(f.get("budget")),
            });
          }}
        >
          Integração desativada. Não informe chaves.
          {["provider", "model", "daily", "monthly", "budget"].map((n, i) => (
            <label key={n}>
              {
                [
                  "Provedor",
                  "Modelo",
                  "Limite diário",
                  "Limite mensal",
                  "Orçamento em reais",
                ][i]
              }
              <input name={n} type={i < 2 ? "text" : "number"} />
            </label>
          ))}
          <button>Salvar parâmetros</button>
        </form>
      )}
    </>
  );
}

function TopicReview() {
  type Draft = {
    topic: string;
    revision: number;
    stage: "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
    body: unknown;
  };
  const [draft, set] = useState<Draft>(),
    [status, show] = useState<unknown>(),
    [note, tell] = useState("");
  const run = async (path: string, data?: unknown) => {
    try {
      const response = await api("operations/" + path, data);
      if (data) {
        set(undefined);
        show(undefined);
        tell("Operação registrada. Consulte o estado atualizado.");
      } else {
        tell("");
        if (path === "status") show(response);
        else set(response as Draft);
      }
    } catch {
      tell(
        "Operação indisponível. Confira a sessão recente, a versão e a validação editorial.",
      );
    }
  };
  const actions = {
    DRAFT: ["IN_REVIEW"],
    IN_REVIEW: ["DRAFT", "APPROVED"],
    APPROVED: ["PUBLISHED"],
    PUBLISHED: ["ARCHIVED"],
    ARCHIVED: [],
  };
  const labels: Record<string, string> = {
    DRAFT: "Devolver",
    IN_REVIEW: "Iniciar revisão",
    APPROVED: "Aprovar",
    PUBLISHED: "Publicar",
    ARCHIVED: "Arquivar",
  };
  return (
    <details className="box">
      <summary>Revisões por tópico e operação</summary>
      <button onClick={() => run("status")}>
        Indicadores, relatos e cobranças
      </button>
      <button
        onClick={() => {
          if (confirm("Reconciliar eventos pendentes no sandbox?"))
            void run("reconcile", {});
        }}
      >
        Reconciliar sandbox
      </button>
      {status !== undefined && <RecordView value={status} />}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set(undefined);
          void run(
            "topic?id=" +
              encodeURIComponent(
                String(new FormData(e.currentTarget).get("topic")),
              ),
          );
        }}
      >
        <label>
          ID do tópico
          <input required name="topic" placeholder="6-1t1" />
        </label>
        <button>Consultar versão</button>
      </form>
      <p role="status">{note}</p>
      {draft && (
        <>
          <h3>
            {draft.topic} · v{draft.revision} · {draft.stage}
          </h3>
          <details>
            <summary>Ver conteúdo e critérios de correção</summary>
            <RecordView value={draft.body} />
          </details>
          {actions[draft.stage].map((decision) => (
            <button
              key={decision}
              onClick={() => {
                const reason = prompt(
                  "Parecer da revisão humana (mínimo de oito caracteres)",
                );
                if (
                  reason &&
                  reason.trim().length >= 8 &&
                  confirm(
                    labels[decision] +
                      " " +
                      draft.topic +
                      " versão " +
                      draft.revision +
                      "?",
                  )
                )
                  void run("topic?id=" + draft.topic, {
                    decision,
                    human: true,
                    reason,
                    revision: draft.revision,
                  });
              }}
            >
              {labels[decision]}
            </button>
          ))}
        </>
      )}
    </details>
  );
}
