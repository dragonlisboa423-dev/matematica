import { staticPilot } from "../config";
import type { User } from "firebase/auth";
export let current: User | null = null;
export function bind(user: User | null) {
  current = user;
}
export async function api<T>(path: string, data?: unknown): Promise<T> {
  if (staticPilot) {
    if (path === "library") return [] as T;
    throw Error("Indisponível no piloto.");
  }
  const user = current;
  const token = await user?.getIdToken();
  const request = () =>
    fetch("/api/" + path, {
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      method: data ? "POST" : "GET",
      body: data ? JSON.stringify(data) : undefined,
      cache: "no-store",
    });
  let response = await request();
  if (
    data === undefined &&
    path.startsWith("course/") &&
    [502, 503, 504].includes(response.status)
  ) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (user !== current) throw Error("A sessão mudou.");
    response = await request();
  }
  if (user !== current) throw Error("A sessão mudou.");
  if (response.status === 409 && path.startsWith("course/editor"))
    throw Error(
      "Atualize a versão e verifique se o texto foi revisado antes de publicar.",
    );
  if (response.status === 409 && path.startsWith("admin/"))
    throw Error("Salve uma versão aprovada e publique sem alterar o texto.");
  if (response.status === 409 && path === "delete")
    throw Error("Cancele a renovação antes de excluir a conta.");
  if (response.status === 409 && path.startsWith("billing/"))
    throw Error(
      "Há um cadastro ou período pago em andamento. Atualize a situação antes de tentar novamente.",
    );
  if (response.status === 400 && path.startsWith("billing/"))
    throw Error("Confira os dados de teste do pagador.");
  if (!response.ok)
    throw Error(
      (
        {
          401: "Entre novamente para continuar.",
          403: "Acesso restrito. Confira suas autorizações.",
          409: "Teste já utilizado.",
        } as Record<number, string>
      )[response.status] || "Serviço temporariamente indisponível.",
    );
  return response.json();
}
