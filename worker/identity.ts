import { createRemoteJWKSet, jwtVerify } from "jose";
export type Env = {
  DB: D1Database;
  ENVIRONMENT?: string;
  OWNER_UID?: string;
  ASAAS_ENV?: string;
  APP_BASE_URL?: string;
  SUPPORT_EMAIL?: string;
  BILLING_ENABLED?: string;
  ASAAS_API_KEY?: string;
  ASAAS_WEBHOOK_TOKEN?: string;
  COURSE_PREVIEW?: string;
  ASSETS: Fetcher;
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_API_KEY?: string;
  TRILHUME_OWNER_UID?: string;
};
const keys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);
export async function identify(req: Request, env: Env) {
  const project = env.FIREBASE_PROJECT_ID,
    authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) throw new Error("401");
  if (!project || !env.FIREBASE_API_KEY) throw new Error("503");
  const token = authorization.slice(7);
  const { payload: p } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    issuer: "https://securetoken.google.com/" + project,
    audience: project,
    requiredClaims: ["auth_time", "sub", "exp", "iat"],
  }).catch(() => {
    throw new Error("401");
  });
  if (
    !p.sub ||
    p.email_verified !== true ||
    typeof p.auth_time !== "number" ||
    p.auth_time > Date.now() / 1000
  )
    throw new Error("403");
  const result = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" +
      encodeURIComponent(env.FIREBASE_API_KEY),
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    },
  );
  if (!result.ok) throw new Error(result.status === 400 ? "401" : "503");
  const user = (
    await result.json<{
      users: {
        localId: string;
        disabled?: boolean;
        emailVerified: boolean;
        validSince: string;
      }[];
    }>()
  ).users?.[0];
  if (
    !user ||
    user.disabled ||
    !user.emailVerified ||
    user.localId !== p.sub ||
    !(Number(user.validSince) <= p.auth_time)
  )
    throw new Error("401");
  return {
    uid: p.sub,
    auth: p.auth_time,
    mfa: !!(p.firebase as { sign_in_second_factor?: string })
      ?.sign_in_second_factor,
  };
}
