import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { brand } from "../config";
import type { Account } from "../config";
type Page = {
  items: {
    title: string;
    url: string;
    review_at: number;
    attempts: number;
    correct: number;
  }[];
  skills: {
    year: string;
    skill: string;
    items: number;
    errors: number;
    pending: number;
  }[];
  next: number | null;
};
type Institution = {
  codes: { code: string }[];
  totals: { status: string; quantity: number; cents: number }[];
};
export function StudyReview({ account }: { account: Account }) {
  const [page, set] = useState<Page>(),
    [cursor, go] = useState(0),
    [school, load] = useState<Institution>(),
    [message, notify] = useState("");
  useEffect(() => {
    let live = true;
    api<Page>("me/progress?cursor=" + cursor)
      .then((p) => {
        if (live) set(p);
      })
      .catch(() => {
        if (live) notify("Não foi possível carregar as revisões.");
      });
    if (brand.institutions && account.role === "INSTITUTION_MANAGER")
      api<Institution>("institution")
        .then((p) => {
          if (live) load(p);
        })
        .catch(() => {
          if (live) notify("Sem vínculo institucional ativo.");
        });
    return () => {
      live = false;
    };
  }, [cursor, account.role]);
  return (
    <section>
      {page && (
        <>
          <h2>Revisão por tópico</h2>
          {!page.items.length && (
            <p>
              Responda a uma questão do curso para agendar sua primeira revisão.
            </p>
          )}
          {page.items.map((t) => (
            <Link className="line" key={t.url} to={t.url}>
              {t.title} · {t.attempts} tentativas · {t.correct} itens certos na
              última resposta ·{" "}
              {account.now >= t.review_at
                ? "Revisar agora"
                : "Revisar em " +
                  new Date(t.review_at * 1000).toLocaleDateString("pt-BR")}
            </Link>
          ))}
          {!!cursor && (
            <button onClick={() => go(Math.max(0, cursor - 20))}>
              Anteriores
            </button>
          )}
          {page.next !== null && (
            <button onClick={() => go(page.next!)}>Próximos</button>
          )}
          {!!page.skills.length && (
            <details>
              <summary>Habilidades a retomar por ano</summary>
              {page.skills.map((s) => (
                <p key={s.year + s.skill}>
                  {s.year}º {+s.year < 4 ? "EM" : "EF"} · {s.skill} · {s.items}{" "}
                  itens · {s.errors} erros · {s.pending} para revisar
                </p>
              ))}
            </details>
          )}
        </>
      )}
      {brand.institutions &&
        account.role === "STUDENT" &&
        !!account.consent && (
          <details>
            <summary>Tenho um código de indicação</summary>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api("referral", {
                    code: new FormData(e.currentTarget).get("code"),
                  });
                  notify("Indicação registrada.");
                } catch {
                  notify(
                    "Confira o código. Só é possível vincular uma instituição antes de assinar.",
                  );
                }
              }}
            >
              <label>
                Código da instituição
                <input name="code" required maxLength={40} />
              </label>
              <p>
                O vínculo é único. A instituição só recebe valores agregados.
              </p>
              <button>Confirmar vínculo</button>
            </form>
          </details>
        )}
      {school && (
        <section className="box">
          <h2>Instituição</h2>
          <p>
            Códigos ativos ·{" "}
            {school.codes.map((c) => c.code).join(", ") || "Nenhum"}
          </p>
          <p>Comissões provisórias, sem repasses.</p>
          {school.totals.map((t) => (
            <p key={t.status}>
              {t.status === "PROVISIONAL" ? "Previstas" : "Estornadas"} ·{" "}
              {t.quantity} ·{" "}
              {(t.cents / 100).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            </p>
          ))}
        </section>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
