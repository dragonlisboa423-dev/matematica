import Billing from "./Billing";
import { staticPilot } from "../config";
import { useState } from "react";
import { auth } from "../services/firebase";
import { api } from "../services/api";
import { years } from "../services/catalog";
import type { Account } from "../config";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  deleteUser,
  updatePassword,
  GoogleAuthProvider,
  signInWithPopup,
  getMultiFactorResolver,
  TotpMultiFactorGenerator,
  multiFactor,
  type MultiFactorError,
} from "firebase/auth";
export default function Profile({
  account,
  refresh,
}: {
  account: Account | null;
  refresh: () => Promise<void>;
}) {
  const [email, E] = useState(""),
    [password, P] = useState(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  const user = auth?.currentUser;
  if (!auth)
    return (
      <>
        <h1>Minha conta</h1>
        <p>
          Autenticação aguardando configuração do Firebase. Você pode estudar
          como visitante.
        </p>
      </>
    );
  const a = auth;
  async function run(fn: () => Promise<unknown>) {
    B(true);
    M("");
    try {
      await fn();
      P("");
      await refresh();
      M("Solicitação concluída.");
    } catch (e) {
      const code = (e as MultiFactorError).code;
      if (code === "auth/unauthorized-domain")
        M("Domínio ainda não autorizado no Firebase.");
      else if (
        code === "auth/operation-not-allowed" ||
        code === "auth/configuration-not-found"
      )
        M("Este método de entrada ainda não está ativado no Firebase.");
      else if (code === "auth/network-request-failed")
        M("Falha de conexão com o Firebase.");
      else if (code === "auth/multi-factor-auth-required") {
        try {
          const r = getMultiFactorResolver(a, e as MultiFactorError),
            hint = r.hints.find((h) => h.factorId === "totp");
          if (!hint) throw Error();
          await r.resolveSignIn(
            TotpMultiFactorGenerator.assertionForSignIn(
              hint.uid,
              prompt("Código do autenticador") || "",
            ),
          );
          P("");
          await refresh();
        } catch {
          M("Verificação adicional não concluída.");
        }
      } else
        M(
          code
            ? "Não foi possível concluir. Verifique os dados ou entre novamente."
            : (e as Error).message,
        );
    } finally {
      B(false);
    }
  }
  const profile = JSON.parse(account?.profile || "{}");
  return (
    <article>
      <h1>Minha conta</h1>
      {staticPilot && (
        <p>
          O progresso fica somente neste navegador. Menores devem pedir ajuda ao
          responsável para criar uma conta.
        </p>
      )}
      <fieldset disabled={busy}>
        {!user ? (
          <>
            <label>
              E-mail
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => E(e.target.value)}
              />
            </label>
            <label>
              Senha
              <input
                type="password"
                value={password}
                onChange={(e) => P(e.target.value)}
              />
            </label>
            <div className="row">
              <button
                className="primary"
                onClick={() =>
                  run(() => signInWithEmailAndPassword(a, email, password))
                }
              >
                Entrar
              </button>
              <button
                onClick={() =>
                  run(async () => {
                    const c = await createUserWithEmailAndPassword(
                      a,
                      email,
                      password,
                    );
                    await sendEmailVerification(c.user);
                  })
                }
              >
                Criar conta
              </button>
              <button
                onClick={() => run(() => sendPasswordResetEmail(a, email))}
              >
                Recuperar senha
              </button>
              {import.meta.env.VITE_GOOGLE_LOGIN === "true" && (
                <button
                  onClick={() =>
                    run(() => signInWithPopup(a, new GoogleAuthProvider()))
                  }
                >
                  Entrar com Google
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p>
              {user.email} ·{" "}
              {staticPilot
                ? user.emailVerified
                  ? "E-mail confirmado"
                  : "Confirmação pendente"
                : account?.state}
            </p>
            <details>
              <summary>Identificador da minha conta (UID)</summary>
              <code style={{ overflowWrap: "anywhere" }}>{user.uid}</code>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(user.uid);
                    M("UID copiado.");
                  } catch {
                    M("Selecione e copie o identificador acima.");
                  }
                }}
              >
                Copiar UID
              </button>
            </details>
            {!user.emailVerified ? (
              <>
                <p>Verifique seu e-mail e entre novamente.</p>
                <button
                  onClick={() =>
                    run(async () => {
                      await user.reload();
                      if (!user.emailVerified)
                        throw Error(
                          "Abra o link de confirmação recebido por e-mail.",
                        );
                      await user.getIdToken(true);
                    })
                  }
                >
                  Já confirmei meu e-mail
                </button>
                <button onClick={() => run(() => sendEmailVerification(user))}>
                  Reenviar confirmação
                </button>
              </>
            ) : (
              <>
                {account && (
                  <form
                    key={account.profile}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      run(() =>
                        api("profile", {
                          ...Object.fromEntries(f),
                          adult: f.has("adult"),
                        }),
                      );
                    }}
                  >
                    <label>
                      Nome de exibição
                      <input
                        name="name"
                        defaultValue={profile.name}
                        required
                        maxLength={60}
                      />
                    </label>
                    <label>
                      Ano escolar
                      <select name="year" defaultValue={profile.year}>
                        {years.map((n) => (
                          <option key={n.id} value={n.year}>
                            {n.title} {n.year < 4 ? "EM" : "EF"}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Objetivo
                      <input name="goal" defaultValue={profile.goal} />
                    </label>
                    <label>
                      Preferências educacionais
                      <input
                        name="preferences"
                        defaultValue={profile.preferences}
                      />
                    </label>
                    {!account.profile && (
                      <label>
                        <input type="checkbox" name="adult" /> Tenho 18 anos ou
                        mais e autorizo o cadastro. Menores devem aguardar
                        autorização do responsável.
                      </label>
                    )}
                    <button>Salvar perfil</button>
                  </form>
                )}
                {account?.profile && !account.consent ? (
                  <p>
                    Aguardando validação da autorização do responsável pela
                    administração.
                  </p>
                ) : null}
                {account?.consent === 1 &&
                  account.state === "FREE" &&
                  account.role === "STUDENT" && (
                    <button
                      className="primary"
                      onClick={() => run(() => api("trial", {}))}
                    >
                      Iniciar teste gratuito de sete dias
                    </button>
                  )}
                {!staticPilot &&
                  account?.consent === 1 &&
                  account.role === "STUDENT" && (
                    <Billing key={user.uid} refresh={refresh} />
                  )}
                <h2>Segurança</h2>
                <label>
                  Nova senha
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => P(e.target.value)}
                  />
                </label>
                <div className="row">
                  <button
                    onClick={() => run(() => updatePassword(user, password))}
                  >
                    Alterar senha
                  </button>
                  {multiFactor(user).enrolledFactors.some(
                    (f) => f.factorId === "totp",
                  ) ? (
                    <p>Aplicativo autenticador configurado.</p>
                  ) : (
                    <button
                      onClick={() =>
                        run(async () => {
                          const m = multiFactor(user),
                            s = await TotpMultiFactorGenerator.generateSecret(
                              await m.getSession(),
                            );
                          const code = prompt(
                            "Insira esta chave no autenticador e informe o código gerado. Não compartilhe a chave. " +
                              s.secretKey,
                          );
                          if (!code) throw Error("Configuração cancelada.");
                          await m.enroll(
                            TotpMultiFactorGenerator.assertionForEnrollment(
                              s,
                              code,
                            ),
                            "Autenticador",
                          );
                        })
                      }
                    >
                      Configurar aplicativo autenticador (MFA)
                    </button>
                  )}
                  {!staticPilot && (
                    <button
                      onClick={() =>
                        run(async () => {
                          try {
                            await api("logout", {});
                          } finally {
                            await signOut(a);
                          }
                        })
                      }
                    >
                      Sair de todas as sessões
                    </button>
                  )}
                </div>
              </>
            )}
            <div className="row">
              <button onClick={() => run(() => signOut(a))}>Sair</button>
              <button
                onClick={() => {
                  if (confirm("Excluir permanentemente conta e progresso?"))
                    run(async () => {
                      if (staticPilot) {
                        await deleteUser(user);
                        localStorage.removeItem("progress:" + user.uid);
                      } else if (user.emailVerified) {
                        await api("delete", {});
                        await signOut(a);
                      } else await deleteUser(user);
                    });
                }}
              >
                Excluir conta
              </button>
            </div>
          </>
        )}
      </fieldset>
      <output>{msg}</output>
    </article>
  );
}
