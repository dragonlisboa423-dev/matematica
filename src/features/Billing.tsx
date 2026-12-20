import { useEffect, useState } from "react";
import { api } from "../services/api";
type Result = { enabled: boolean; status: string; invoice?: string };
export default function Billing() {
  const [data, set] = useState<Result>(),
    [pending, busy] = useState(false),
    [error, fail] = useState("");
  useEffect(() => {
    let live = true;
    api<Result>("billing/status")
      .then((d) => {
        if (live) set(d);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  if (!data?.enabled) return null;
  async function change(action: string) {
    busy(true);
    fail("");
    try {
      set(
        await api<Result>(
          "billing/" + action,
          action === "status" ? undefined : {},
        ),
      );
    } catch {
      fail(
        "Não foi possível confirmar a operação. Confira o cadastro de teste e a sessão.",
      );
    } finally {
      busy(false);
    }
  }
  return (
    <section>
      <h2>Assinatura em sandbox</h2>
      <p>Simulação de integração · {data.status}</p>
      <div className="row">
        <button onClick={() => change("status")} disabled={pending}>
          Atualizar situação
        </button>
        {["NONE", "CREATING", "PENDING"].includes(data.status) &&
          !data.invoice && (
            <button disabled={pending} onClick={() => change("checkout")}>
              Solicitar fatura de teste
            </button>
          )}
        {data.invoice && (
          <a href={data.invoice} target="_blank" rel="noopener noreferrer">
            Abrir fatura no Asaas
          </a>
        )}
        {data.status !== "NONE" && data.status !== "CANCELED" && (
          <button
            disabled={pending}
            onClick={() => {
              if (confirm("Cancelar assinatura de teste?")) change("cancel");
            }}
          >
            Cancelar assinatura de teste
          </button>
        )}
      </div>
      <output>{error}</output>
    </section>
  );
}
