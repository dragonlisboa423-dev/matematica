import { useState } from "react";
import katex from "katex";
import { api } from "../services/api";
type Version = {
  revision: number;
  stage: string;
  history: { revision: number; stage: string; content: string }[];
  snapshot: unknown;
};
export default function Revision() {
  const [id, I] = useState("6-1"),
    [data, D] = useState<Version>(),
    [msg, M] = useState(""),
    [raw, R] = useState(""),
    [stage, S] = useState("IN_PROGRESS");
  const path = "course/editor?id=" + encodeURIComponent(id);
  async function load() {
    try {
      const v = await api<Version>(path);
      D(v);
      R(JSON.stringify(v.snapshot, null, 2));
      S("IN_PROGRESS");
      M("");
    } catch {
      M("Módulo indisponível.");
    }
  }
  async function submit() {
    try {
      const snapshot = JSON.parse(raw);
      katex.renderToString(snapshot.lesson.formula, {
        strict: "error",
        throwOnError: true,
        trust: false,
      });
      const reason = prompt("Justificativa da alteração (5 a 250 caracteres)");
      if (
        !reason ||
        !confirm(
          "Confirmar " +
            stage +
            "? A revisão e a publicação exigem leitura e conferência humana de todos os itens.",
        )
      )
        return;
      await api(path, {
        revision: data?.revision,
        reason,
        stage,
        snapshot,
        confirm: true,
      });
      await load();
      M("Versão registrada.");
    } catch (e) {
      M((e as Error).message);
    }
  }
  return (
    <details>
      <summary>Revisão do curso guiado</summary>
      <p>
        Use o identificador do mapa curricular. Edite title, theory, example,
        mistake, formula e os itens. Para ordenar na unidade adicione position
        (inteiro positivo) a lesson. Mantenha identificadores e a quantidade de
        questões.
      </p>
      <div className="row">
        <input
          aria-label="Código do módulo"
          value={id}
          onChange={(e) => {
            I(e.target.value);
            D(undefined);
          }}
        />
        <button onClick={load}>Consultar</button>
      </div>
      <output>{msg}</output>
      {data && (
        <>
          <p>
            Versão {data.revision} · {data.stage}
          </p>
          <label>
            Importar JSON para revisão
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f && f.size < 50000) R(await f.text());
              }}
            />
          </label>
          <textarea
            rows={16}
            aria-label="Material e resoluções"
            value={raw}
            onChange={(e) => R(e.target.value)}
          />
          <a
            download={"modulo-" + id + ".json"}
            href={
              "data:application/json;charset=utf-8," + encodeURIComponent(raw)
            }
          >
            Exportar JSON
          </a>
          <div className="row">
            <select
              aria-label="Estado editorial"
              value={stage}
              onChange={(e) => S(e.target.value)}
            >
              {[
                "DRAFT",
                "IN_PROGRESS",
                "AWAITING_REVIEW",
                "REVIEWED",
                "PUBLISHED",
                "ARCHIVED",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button onClick={submit}>Salvar revisão</button>
          </div>
          {data.history.map((v) => (
            <button
              key={v.revision}
              onClick={() => {
                R(JSON.stringify(JSON.parse(v.content), null, 2));
                S("DRAFT");
              }}
            >
              Recuperar versão {v.revision} · {v.stage}
            </button>
          ))}
        </>
      )}
    </details>
  );
}
