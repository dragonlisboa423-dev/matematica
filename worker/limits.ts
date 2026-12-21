import type { Env } from "./identity";

// Only the local development worker can serve drafts.
export function localPreview(req: Request, env: Env) {
  return (
    (!env.ENVIRONMENT || env.ENVIRONMENT === "local") &&
    env.COURSE_PREVIEW === "local" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(req.url).hostname)
  );
}

export async function allowPublic(req: Request, env: Env) {
  const minute = Math.floor(Date.now() / 60000);
  const input = req.headers.get("CF-Connecting-IP") || "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(minute + "|" + input),
  );
  const bucket = Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
  const count = await env.DB.prepare(
    "INSERT INTO public_limits VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count",
  )
    .bind(bucket, minute)
    .first<number>("count");
  if (count === 1)
    await env.DB.prepare("DELETE FROM public_limits WHERE window<?")
      .bind(minute - 1)
      .run();
  return count !== null && count <= (localPreview(req, env) ? 3000 : 120);
}
