import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api, current } from "../services/api";
import { brand } from "../config";
type Result = {
  enabled: boolean;
  hasCustomer: boolean;
  status: string;
  access: string;
  paidUntil: number | null;
  now: number;
  invoice?: string;
  history: {
    starts: number;
    ends: number;
    amount: number;
    status: string;
    method?: string;
    url?: string;
  }[];
};
const names: Record<string, string> = {
  NONE: "Sem assinatura",
  CREATING: "Preparando contrato",
  PENDING: "Aguardando pagamento",
  RECEIVED: "Pagamento recebido",
  CONFIRMED: "Pagamento confirmado",
  OVERDUE: "Pagamento vencido",
  CANCELED: "Renovação cancelada",
  REFUNDED: "Pagamento estornado",
  REVIEW: "Em análise",
  CHARGEBACK_REQUESTED: "Pagamento contestado",
  CHARGEBACK_DISPUTE: "Contestação em análise",
  CREDIT_CARD: "Cartão",
  PIX: "Pix",
  BOLETO: "Boleto",
  UNDEFINED: "Escolha na fatura",
  REFUSED: "Pagamento recusado",
  ACTIVE: "Acesso pago ativo",
  EXPIRED: "Assinatura expirada",
  PAST_DUE: "Em atraso",
  REVOKED: "Acesso pago suspenso",
};
const date = (s: number) =>
  new Date(s * 1000).toLocaleDateString("pt-BR", { timeZone: "UTC" });
const money = (c: number) =>
  (c / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: brand.currency,
  });
export default function Billing({ refresh }: { refresh: () => Promise<void> }) {
  const [data, set] = useState<Result>(),
    [pending, busy] = useState(false),
    [error, fail] = useState(""),
    [method, choose] = useState("UNDEFINED");
  useEffect(() => {
    let live = true;
    api<Result>("billing/status")
      .then((r) => {
        if (live) set(r);
      })
      .catch(() => {
        if (live) fail("Não foi possível consultar a assinatura.");
      });
    return () => {
      live = false;
    };
  }, []);
  async function run(action: string, payload?: unknown) {
    const user = current;
    busy(true);
    fail("");
    try {
      const result = await api<Result>("billing/" + action, payload);
      if (user === current) {
        set(result);
        await refresh();
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      busy(false);
    }
  }
  if (data && !data.enabled)
    return <p>Contratação indisponível durante a revisão.</p>;
  const status = data?.status ?? "NONE";
  const start =
    status === "NONE" || (status === "CANCELED" && !data?.paidUntil);
  return (
    <section className="box" aria-label="Assinatura mensal">
      <h2>Assinatura mensal</h2>
      <p className="tag">Ambiente de testes · Sem pagamento real</p>
      {!data && !error && <p role="status">Consultando assinatura…</p>}
      {data && (
        <>
          <p>
            <strong>{names[status] ?? "Verificando pagamento"}</strong> ·{" "}
            {money(brand.monthly)} por mês
          </p>
          {data.paidUntil ? (
            <p>
              Acesso pago até o início de {date(data.paidUntil)} em UTC.{" "}
              {data.paidUntil - data.now < 259200 &&
                "O período pago termina em breve."}
            </p>
          ) : (
            data.access === "EXPIRED" && <p>Período pago encerrado.</p>
          )}
          {start && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run("checkout", {
                  method,
                  accept: f.has("accept"),
                  payer: data.hasCustomer
                    ? undefined
                    : { name: f.get("name"), cpfCnpj: f.get("document") },
                });
              }}
            >
              {!data.hasCustomer && (
                <>
                  <p>
                    Use apenas dados de teste autorizados para o Sandbox. Os
                    dados do pagador são enviados ao Asaas.
                  </p>
                  <label>
                    Nome do pagador de teste
                    <input
                      required
                      minLength={3}
                      maxLength={100}
                      name="name"
                      autoComplete="off"
                    />
                  </label>
                  <label>
                    CPF ou CNPJ de teste, só dígitos
                    <input
                      required
                      name="document"
                      inputMode="numeric"
                      autoComplete="off"
                      pattern="[0-9]{11}([0-9]{3})?"
                    />
                  </label>
                </>
              )}
              <label>
                Forma de pagamento
                <select value={method} onChange={(e) => choose(e.target.value)}>
                  {["UNDEFINED", "PIX", "BOLETO", "CREDIT_CARD"].map((k) => (
                    <option value={k} key={k}>
                      {names[k]}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Pix comum e boleto exigem pagamento a cada mês. A recorrência no
                cartão depende da autorização no Asaas e das opções disponíveis
                na fatura.
              </p>
              <label>
                <input type="checkbox" required name="accept" /> Confirmo a
                contratação mensal em ambiente de testes.
              </label>
              <button className="primary" disabled={pending}>
                {status === "CANCELED"
                  ? "Reativar no Sandbox"
                  : "Gerar cobrança de teste"}
              </button>
            </form>
          )}
          {data.invoice ? (
            <a
              className="primary"
              href={data.invoice}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir cobrança no Asaas
            </a>
          ) : (
            ["CREATING", "PENDING", "OVERDUE"].includes(status) && (
              <button
                disabled={pending}
                onClick={() => run("checkout", { accept: true })}
              >
                Localizar fatura
              </button>
            )
          )}
          {status !== "NONE" &&
            status !== "CANCELED" &&
            status !== "CREATING" && (
              <button
                disabled={pending}
                onClick={() => {
                  if (
                    confirm(
                      "Cancelar as próximas cobranças? O período já pago será preservado.",
                    )
                  )
                    void run("cancel", {});
                }}
              >
                Cancelar renovação
              </button>
            )}
          {data.paidUntil && (
            <Link className="line" to="/curso">
              Continuar estudando
            </Link>
          )}
          <h3>Histórico financeiro</h3>
          {!data.history.length && <p>Nenhuma cobrança registrada.</p>}
          {data.history.map((h, i) => (
            <p key={i}>
              {date(h.starts)} · {money(h.amount)} ·{" "}
              {names[h.status] ?? "Em análise"} {h.method && names[h.method]}{" "}
              {h.url && (
                <a href={h.url} target="_blank" rel="noopener noreferrer">
                  Ver fatura
                </a>
              )}
            </p>
          ))}
        </>
      )}
      <button disabled={pending} onClick={() => run("status")}>
        {pending ? "Consultando…" : "Atualizar situação"}
      </button>
      <p role="status">{error}</p>
    </section>
  );
}
