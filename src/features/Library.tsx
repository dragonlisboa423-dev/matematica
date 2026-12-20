import { staticPilot } from "../config";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Search } from "lucide-react";
import {
  available,
  byId,
  nodes,
  paths,
  topics,
  years,
  search,
  fold,
} from "../services/catalog";
import { api } from "../services/api";
import type { Material, Progress } from "../config";
export function Years() {
  return (
    <section>
      <div className="sectionTitle">
        <h2>Escolha seu ano</h2>
        <Link to="/matematica">Biblioteca completa →</Link>
      </div>
      <div className="years">
        {years.map((n) => (
          <Link key={n.id} to={n.id}>
            <ArrowUpRight size={17} />
            <strong>{n.title}</strong>
            {n.year > 4 ? "Fundamental" : "Médio"}
          </Link>
        ))}
      </div>
    </section>
  );
}
export function Library({ path, p }: { path: string; p: Progress }) {
  const n = byId.get(path),
    [q, Q] = useState(""),
    [stage, S] = useState(""),
    [year, Y] = useState(""),
    [level, L] = useState(""),
    [ready, R] = useState(false),
    [list, D] = useState<Material[]>([]);
  useEffect(() => {
    api<Material[]>("library")
      .then(D)
      .catch(() => {});
  }, []);
  if (!n) return <h1>Categoria inexistente</h1>;
  const root = path === "/matematica",
    filter = !!(q || year || stage || level || ready);
  const published = (id: string) =>
    list.some((m) => m.node === id || m.node.startsWith(id + "/"));
  const matched = list.filter((m) =>
    filter
      ? (m.node === (year || stage || path) ||
          m.node.startsWith((year || stage || path) + "/")) &&
        fold(m.title).includes(fold(q)) &&
        (!level || byId.get(m.node)?.difficulty === level)
      : m.node === path || root,
  );
  const results = filter
    ? search(year || stage || path, q, level, false).filter(
        (v) => !ready || available(v.id) || published(v.id),
      )
    : nodes.filter((v) => v.parent === path);
  const crumbs = nodes.filter((v) => path.startsWith(v.id + "/"));
  const links = (ids: string[]) =>
    ids.map((id) => (
      <Link key={id} to={id}>
        {byId.get(id)?.title}
      </Link>
    ));
  return (
    <>
      <nav className="row">
        {crumbs.map((v) => (
          <Link key={v.id} to={v.id}>
            {v.title} /
          </Link>
        ))}
      </nav>
      <h1>{root ? "Biblioteca" : n.title}</h1>
      {!staticPilot && (
        <Link
          className="primary"
          to={n.year ? "/curso?ano=" + n.year : "/curso"}
        >
          Curso guiado e avaliações →
        </Link>
      )}
      {n.year > 0 && (
        <p>
          {n.year}º ano · {n.classification} · {n.difficulty} ·{" "}
          {available(path)
            ? "Piloto disponível"
            : published(path)
              ? "Publicado"
              : "Em preparação"}
        </p>
      )}
      <div className="row">
        <Search aria-hidden />
        <input
          placeholder="Pesquisar assunto"
          aria-label="Pesquisar assunto"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        {root && (
          <>
            <select
              aria-label="Etapa"
              onChange={(e) => {
                S(e.target.value);
                Y("");
              }}
            >
              <option value="">Todas as etapas</option>
              {nodes
                .filter((v) => v.type === "etapa")
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title}
                  </option>
                ))}
            </select>
            <select
              aria-label="Ano"
              value={year}
              onChange={(e) => Y(e.target.value)}
            >
              <option value="">Todos os anos</option>
              {years
                .filter((v) => v.id.startsWith(stage))
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title}
                  </option>
                ))}
            </select>
          </>
        )}
        <select aria-label="Dificuldade" onChange={(e) => L(e.target.value)}>
          <option value="">Todos os níveis</option>
          {["Básico", "Intermediário", "Avançado"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <label>
          <input type="checkbox" onChange={(e) => R(e.target.checked)} />{" "}
          Disponíveis
        </label>
      </div>
      {!!n.requires.length && <p>Pré-requisitos · {links(n.requires)}</p>}
      {!!n.related.length && <p>Relacionados · {links(n.related)}</p>}
      {!filter && available(path) && (
        <div className="box">
          <b>Equações do primeiro grau · Piloto</b>
          {topics
            .filter((t) => t.id.startsWith(path))
            .map((t) => (
              <Link className="line" key={t.id} to={"/aula/" + t.lesson}>
                {t.lesson}. {t.title} {p.done.includes(t.lesson!) ? "✓" : ""}
              </Link>
            ))}
        </div>
      )}
      {matched.map((m) => (
        <Link className="line" key={m.id} to={"/material/" + m.id}>
          {m.title} · {m.access}
        </Link>
      ))}
      {filter && !results.length && !matched.length && (
        <p>Nenhum resultado para esses filtros.</p>
      )}
      {results.map((v) => (
        <Link className="line" key={v.id} to={v.id}>
          <strong>{v.title}</strong>
          <small>
            {v.year > 0 ? v.year + "º ano · " : ""}
            {available(v.id)
              ? "Piloto"
              : published(v.id)
                ? "Publicado"
                : "Em preparação"}{" "}
            →
          </small>
        </Link>
      ))}
      {root && !filter && (
        <>
          <Years />
          <h2>Trilhas especiais</h2>
          {paths.map((v) => (
            <details key={v.title}>
              <summary>{v.title}</summary>
              {v.items.map((i) =>
                i.ref ? (
                  <Link className="line" key={i.title} to={i.ref}>
                    {i.title}
                  </Link>
                ) : (
                  <p key={i.title}>{i.title} · Matriz pendente</p>
                ),
              )}
            </details>
          ))}
        </>
      )}
    </>
  );
}
