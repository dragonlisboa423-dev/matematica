import { publicTitles } from "../src/publicRoutes";
import { overview } from "./metrics";
import { management } from "./management";
import { acceptWebhook, billing, enabled, reconcile, sweep } from "./payments";
import { allowPublic, localPreview } from "./limits";
import { course } from "./course";
import { z } from "zod";
import { offer as brand } from "./offer";
import { sections } from "../src/config";
import { identify, type Env } from "./identity";
import { can, owner, state, trialSQL, trialArgs } from "./access";
const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const invalid = (status = 403) => json({ error: status }, status);
const list = z.array(z.int().min(1).max(3)).max(3);
const progress = z.strictObject({
  done: list,
  stars: list,
  history: list,
  answers: z.array(z.boolean()).max(5000),
  scores: z.array(z.int().min(0).max(3)).max(500),
});
const profile = z.strictObject({
  name: z.string().trim().min(1).max(60),
  year: z.enum(["6", "7", "8", "9", "1", "2", "3"]),
  goal: z.string().max(150),
  preferences: z.string().max(150),
  adult: z.boolean(),
});
const material = z.strictObject({
  id: z.string().regex(/^[a-z0-9_]{1,60}$/),
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(35000),
  groupId: z.string().max(60).optional(),
  node: z.string().max(512),
  kind: z.enum([
    "Categoria",
    "Unidade",
    "Conteúdo",
    "Subconteúdo",
    "Aula",
    "Exercício",
    "Simulado",
    "Flashcard",
    "Laboratório",
  ]),
  status: z.enum([
    "DRAFT",
    "AWAITING_REVIEW",
    "REVISION_REQUIRED",
    "APPROVED",
    "PUBLISHED",
    "ARCHIVED",
  ]),
  position: z.int(),
  access: z.enum(["FREE", "PREMIUM"]),
});
const product = brand.product;
async function serve(req: Request, env: Env) {
  const ownerUid = env.OWNER_UID || env.TRILHUME_OWNER_UID;
  const { pathname: path, searchParams: params, origin } = new URL(req.url);
  if (path === "/sitemap.xml") {
    if (req.method !== "GET") return invalid(405);
    const site = new URL(env.APP_BASE_URL || origin);
    if (site.origin !== origin || !["https:", "http:"].includes(site.protocol))
      return invalid(404);
    const root = site.origin.replaceAll("&", "&amp;");
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        Array.from(
          publicTitles.keys(),
          (route) => "<url><loc>" + root + "/" + route + "</loc></url>",
        ).join("") +
        "</urlset>",
      {
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=900",
        },
      },
    );
  }
  if (path === "/administracao" || path.startsWith("/administracao/")) {
    // Direct navigation never returns the panel or administrative data.
    if (!req.headers.has("Authorization")) {
      const shell = await env.ASSETS.fetch(
        new Request(origin + "/", { headers: { Accept: "text/html" } }),
      );
      return new Response(shell.body, {
        status: 403,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      });
    }
    const who = await identify(req, env);
    const record = await env.DB.prepare(
      "SELECT revoked,suspended FROM users WHERE uid=?",
    )
      .bind(who.uid)
      .first<{ revoked: number; suspended: number }>();
    if (
      !record ||
      record.suspended ||
      !owner(who.uid, ownerUid, who.mfa, who.auth, record.revoked)
    )
      return invalid();
    return env.ASSETS.fetch(new Request(origin + "/"));
  }
  if (!path.startsWith("/api/")) return env.ASSETS.fetch(req);
  if (path === "/api/webhooks/asaas") return acceptWebhook(req, env);
  const post = req.method === "POST";
  if (!post && req.method !== "GET") return invalid(405);
  if (
    post &&
    (req.headers.get("origin") !== origin ||
      req.headers.get("content-type") !== "application/json")
  )
    return invalid();
  const sql = (query: string, ...args: (string | number)[]) =>
    env.DB.prepare(query).bind(...args);
  const rows = async (q: string, ...args: (string | number)[]) =>
    (await sql(q, ...args).all()).results;
  const read = async () => {
    const raw = await req.text();
    if (raw.length > 50000) throw new Error("413");
    return JSON.parse(raw);
  };
  const preview = localPreview(req, env);
  const courseEnv = preview ? env : { ...env, COURSE_PREVIEW: undefined };
  const topicPath = path.match(
    /^\/api\/topics\/([1-36789]-\d+t\d+)(\/exercises)?$/,
  );
  if (topicPath) params.set("id", topicPath[1]);
  const courseRoute =
    path === "/api/catalog"
      ? "catalog"
      : path === "/api/attempts"
        ? "editorial-answer"
        : topicPath
          ? topicPath[2]
            ? "exercises"
            : "editorial"
          : path.startsWith("/api/course/")
            ? path.slice(12)
            : "";
  const metadata = courseRoute === "index" || courseRoute === "catalog";
  const publicPreview =
    preview &&
    [
      "lesson",
      "task",
      "editorial",
      "editorial-answer",
      "asset",
      "exercises",
      "exam",
    ].includes(courseRoute) &&
    !req.headers.has("authorization");
  if (
    metadata ||
    publicPreview ||
    path === "/api/library" ||
    path === "/api/material" ||
    !req.headers.has("authorization")
  ) {
    if (!(await allowPublic(req, env))) return invalid(429);
  }
  if (metadata || publicPreview) {
    if (metadata && post) return invalid(405);
    return course(
      courseEnv,
      courseRoute,
      post ? await read() : null,
      undefined,
      false,
      params,
    );
  }
  if (path === "/api/contact" && !post)
    return json({
      email: z.email().safeParse(env.SUPPORT_EMAIL).success
        ? env.SUPPORT_EMAIL
        : null,
    });
  if (courseRoute && !req.headers.has("authorization")) return invalid(401);
  if (path === "/api/ai") return invalid(503);
  if (path === "/api/library")
    return json(
      await rows(
        "SELECT id,title,kind,node,access,coalesce((SELECT parent FROM material_groups WHERE child=id),'') groupId FROM materials WHERE status='PUBLISHED' ORDER BY position",
      ),
    );
  const item =
    path === "/api/material"
      ? await sql(
          "SELECT * FROM materials WHERE id=? AND status='PUBLISHED'",
          params.get("id") || "",
        ).first()
      : null;
  if (path === "/api/material" && !item) return invalid(404);
  if (item?.access === "FREE") return json(item);
  const { uid, auth, mfa } = await identify(req, env);
  const now = Math.floor(Date.now() / 1000),
    fresh = now - auth < 300;
  if (post && path === "/api/delete" && fresh) {
    const previous = await sql(
      "SELECT revoked FROM users WHERE uid=?",
      uid,
    ).first<number>("revoked");
    if (previous !== null && auth <= previous) return invalid(401);
    if (uid === ownerUid && !mfa) return invalid();
    if (
      await sql(
        "SELECT 1 FROM billing_subscriptions WHERE uid=? AND status!='CANCELED'",
        uid,
      ).first()
    )
      return json({ error: "CANCEL_FIRST" }, 409);
    await env.DB.batch([
      sql("INSERT OR IGNORE INTO pending_deletions(uid) VALUES(?)", uid),
      sql("DELETE FROM rate_limits WHERE subject=?", uid),
      sql("DELETE FROM users WHERE uid=?", uid),
    ]);
    const result = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:delete?key=" +
        encodeURIComponent(env.FIREBASE_API_KEY!),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idToken: req.headers.get("Authorization")!.slice(7),
        }),
      },
    );
    if (!result.ok) return invalid(503);
    await sql("DELETE FROM pending_deletions WHERE uid=?", uid).run();
    return json(true);
  }
  if (await sql("SELECT uid FROM pending_deletions WHERE uid=?", uid).first())
    return invalid();
  if (
    post ||
    courseRoute ||
    path.startsWith("/api/operations/") ||
    path.startsWith("/api/billing/") ||
    path === "/api/me/progress" ||
    path === "/api/institution"
  ) {
    const rate = await sql(
      "INSERT INTO rate_limits VALUES(?,?,1) ON CONFLICT(subject) DO UPDATE SET window=excluded.window,count=CASE WHEN window=excluded.window THEN count+1 ELSE 1 END RETURNING count",
      uid,
      Math.floor(now / 60),
    ).first<number>("count");
    if (rate && rate > 60) return invalid(429);
  }
  await sql(
    "INSERT INTO users(uid,seen) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET seen=excluded.seen WHERE users.seen < excluded.seen-300",
    uid,
    now,
  ).run();
  const user = await sql("SELECT * FROM users WHERE uid=?", uid).first<{
    revoked: number;
    suspended: number;
    role: string;
    profile: string;
    consent: number;
  }>();
  if (!user || auth <= user.revoked) return invalid(401);
  if (path === "/api/delete") return invalid(401);
  if (user.suspended) return invalid();
  const admin = owner(uid, ownerUid, mfa, auth, user.revoked);
  if (
    path.startsWith("/api/operations/") ||
    ["/api/referral", "/api/institution", "/api/me/progress"].includes(path)
  )
    return management(
      env,
      path,
      uid,
      user.role,
      !!user.consent,
      admin,
      fresh,
      params,
      post,
      read,
    );
  if (path.startsWith("/api/billing/")) {
    if (uid === ownerUid) return invalid();
    const action = path.slice("/api/billing/".length);
    if (!user.consent || user.role !== "STUDENT" || admin) return invalid();
    if (post && !fresh) return invalid(401);
    if (env.APP_BASE_URL && new URL(env.APP_BASE_URL).origin !== origin)
      return invalid();
    return billing(env, uid, action, post, post ? await read() : undefined);
  }
  if (courseRoute === "editor" || courseRoute === "stats") {
    if (!admin) return invalid();
    if (post && !fresh) return invalid(401);
    return course(
      courseEnv,
      courseRoute,
      post ? await read() : null,
      uid,
      true,
      params,
    );
  }
  if (path.startsWith("/api/admin/")) {
    const page = path.slice(11);
    if (!brand.institutions && ["instituicoes", "afiliados"].includes(page))
      return invalid(404);
    if (!can("admin", "", admin, "") || !sections.includes(page))
      return invalid();
    if (post) {
      if (!fresh) return invalid(401);
      const { action, reason, target, data } = z
        .object({
          action: z.enum([
            "suspender",
            "reativar",
            "revogar",
            "cortesia",
            "remover",
            "autorizar",
            "salvar",
            "ia",
          ]),
          reason: z.string().trim().min(5).max(250),
          target: z.string().min(1).max(128),
          data: z.unknown().optional(),
          confirm: z.literal(true),
        })
        .parse(await read());
      const ops = [
        sql(
          "INSERT INTO audit(actor,action,target,reason) VALUES(?,?,?,?)",
          uid,
          action,
          target,
          reason,
        ),
      ];
      if (action === "salvar") {
        const m = material.parse(data);
        if (target !== m.id) return invalid();
        if (m.status === "PUBLISHED") {
          const previous = await sql(
            "SELECT title,body,status,kind,node FROM materials WHERE id=?",
            m.id,
          ).first();
          if (
            !previous ||
            previous.status !== "APPROVED" ||
            previous.body !== m.body ||
            previous.title !== m.title ||
            previous.node !== m.node ||
            previous.kind !== m.kind
          )
            return invalid(409);
        }
        ops.push(
          sql(
            "INSERT INTO materials(id,node,kind,title,body,status,access,position,updated) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET node=excluded.node,kind=excluded.kind,title=excluded.title,body=excluded.body,status=excluded.status,access=excluded.access,position=excluded.position,updated=excluded.updated",
            m.id,
            m.node,
            m.kind,
            m.title,
            m.body,
            m.status,
            m.access,
            m.position,
            now,
          ),
          sql(
            "INSERT INTO versions(material,snapshot) VALUES(?,?)",
            m.id,
            JSON.stringify(m),
          ),
        );
        ops.push(sql("DELETE FROM material_groups WHERE child=?", m.id));
        if (m.groupId) {
          if (
            m.groupId === m.id ||
            !(await sql(
              "SELECT id FROM materials WHERE id=? AND kind IN ('Categoria','Unidade','Conteúdo','Subconteúdo')",
              m.groupId,
            ).first())
          )
            return invalid(400);
          ops.push(
            sql(
              "INSERT INTO material_groups(child,parent) VALUES(?,?)",
              m.id,
              m.groupId,
            ),
          );
        }
      } else if (action === "ia") {
        const settings = z
          .strictObject({
            provider: z.string().max(40),
            model: z.string().max(60),
            daily: z.int().nonnegative(),
            monthly: z.int().nonnegative(),
            budget: z.number().min(0).max(50),
          })
          .parse(data);
        ops.push(
          sql(
            "INSERT OR REPLACE INTO settings VALUES('ia',?)",
            JSON.stringify(settings),
          ),
        );
      } else {
        if (
          target === uid ||
          !(await sql("SELECT uid FROM users WHERE uid=?", target).first())
        )
          return invalid();
        const change = {
          suspender: "suspended=1,revoked=unixepoch()",
          reativar: "suspended=0",
          revogar: "revoked=unixepoch()",
          autorizar: "consent=1",
        };
        if (action === "cortesia")
          ops.push(
            sql(
              "INSERT OR REPLACE INTO entitlements(id,uid,product,kind,state,until) VALUES(?,?,?,'grant','ACTIVE',?)",
              "grant:" + target,
              target,
              product,
              now + 2592000,
            ),
          );
        else if (action === "remover")
          ops.push(
            sql(
              "DELETE FROM entitlements WHERE uid=? AND kind='grant'",
              target,
            ),
          );
        else
          ops.push(
            sql("UPDATE users SET " + change[action] + " WHERE uid=?", target),
          );
      }
      await env.DB.batch(ops);
      return json(true);
    }
    const from = z.coerce
        .number()
        .int()
        .nonnegative()
        .parse(params.get("from") || 0),
      to = z.coerce
        .number()
        .int()
        .nonnegative()
        .parse(params.get("to") || now);
    if (page === "usuarios")
      return json(
        await rows(
          "SELECT uid,role,json_extract(profile,'$.name') nome,json_extract(profile,'$.year') ano,created,seen,suspended,consent,(SELECT ends FROM trials t WHERE t.uid=u.uid) fim,(SELECT group_concat(kind||':'||state||':'||until) FROM entitlements e WHERE e.uid=u.uid) direitos FROM users u ORDER BY created DESC LIMIT 200",
        ),
      );
    if (
      [
        "conteudos",
        "curriculo",
        "exercicios",
        "flashcards",
        "simulados",
        "laboratorios",
      ].includes(page)
    )
      return json({
        materials: await rows(
          "SELECT id,node,kind,title,body,status,access,position,coalesce((SELECT parent FROM material_groups WHERE child=id),'') groupId FROM materials WHERE id NOT LIKE 'pilot-%' ORDER BY position",
        ),
        versions: await rows(
          "SELECT * FROM versions ORDER BY id DESC LIMIT 100",
        ),
      });
    const queries: Record<string, string> = {
      "testes-gratuitos": "SELECT * FROM trials",
      assinaturas:
        "SELECT c.status,c.created,c.amount centavos,c.canceled,p.status pagamento,p.starts,p.ends FROM contracts c LEFT JOIN billing_payments p ON p.subscription=c.provider ORDER BY c.created DESC",
      auditoria: "SELECT * FROM audit ORDER BY id DESC",
      seguranca: "SELECT * FROM security_events",
      instituicoes: "SELECT * FROM institutions",
      "inteligencia-artificial": "SELECT * FROM settings",
      configuracoes: "SELECT * FROM settings",
    };
    if (queries[page]) return json(await rows(queries[page] + " LIMIT 200"));
    if (!["visao-geral", "relatorios"].includes(page)) return json([]);
    return json({
      acessos: await rows(
        "SELECT lesson aula,count(*) visitas FROM activity WHERE created BETWEEN ? AND ? GROUP BY lesson ORDER BY visitas DESC",
        from,
        to,
      ),
      lancamento: await overview(env, now, from, to),
      usuarios: await sql(
        "SELECT count(*) total,count(*) FILTER(WHERE created BETWEEN ? AND ?) cadastros,count(*) FILTER(WHERE seen BETWEEN ? AND ?) ativos FROM users",
        from,
        to,
        from,
        to,
      ).first(),
      testes: await sql(
        "SELECT count(*) FILTER(WHERE ends>?) ativos,count(*) FILTER(WHERE ends<=?) expirados FROM trials WHERE started BETWEEN ? AND ?",
        now,
        now,
        from,
        to,
      ).first(),
      assinaturas: await rows(
        "SELECT state,count(*) total FROM entitlements WHERE kind='subscription' AND until>? GROUP BY state",
        now,
      ),
      ia: await sql(
        "SELECT count(*) consultas,sum(tokens) tokens FROM ai_usage WHERE created BETWEEN ? AND ?",
        from,
        to,
      ).first(),
      exercicios: await sql(
        "SELECT count(*) tentativas,avg(value)*100 aproveitamento FROM progress,json_each(data,'$.answers')",
      ).first(),
      anos: await rows(
        "SELECT json_extract(profile,'$.year') ano,count(*) perfis FROM users WHERE profile IS NOT NULL GROUP BY ano",
      ),
      erros: await rows(
        "SELECT event,count(*) total FROM security_events WHERE created BETWEEN ? AND ? GROUP BY event",
        from,
        to,
      ),
    });
  }
  if (path === "/api/logout" && post) {
    await sql("UPDATE users SET revoked=? WHERE uid=?", now, uid).run();
    return json(true);
  }
  if (post && path === "/api/profile") {
    const p = profile.parse(await read());
    await sql(
      "UPDATE users SET profile=?,consent=CASE WHEN profile IS NULL THEN ? ELSE consent END WHERE uid=?",
      JSON.stringify(p),
      Number(p.adult),
      uid,
    ).run();
    return json(true);
  }
  const rights = (
    await sql(
      "SELECT state,until FROM entitlements WHERE uid=? AND product=?",
      uid,
      product,
    ).all<{ state: string; until: number }>()
  ).results;
  if (enabled(env)) {
    const paid = await sql(
      "SELECT max(ends) until FROM entitlement_ledger WHERE uid=? AND product=? AND active=1 AND starts<=? AND ends>?",
      uid,
      product,
      now,
      now,
    ).first<number>("until");
    if (paid) rights.push({ state: "ACTIVE", until: paid });
  }
  if (post && path === "/api/trial") {
    if (
      !user.profile ||
      !user.consent ||
      admin ||
      state(now, null, rights) === "ACTIVE"
    )
      return invalid();
    const result = await sql(trialSQL, ...trialArgs(uid, now, auth)).run();
    if (!result.meta.changes) return invalid(409);
  }
  const ends = await sql(
    "SELECT ends FROM trials WHERE uid=? AND product=?",
    uid,
    product,
  ).first<number>("ends");
  const level = state(Math.floor(Date.now() / 1000), ends, rights);
  const entitled =
    admin || (!!user.consent && can("course", level, false, "PREMIUM"));
  if (path === "/api/me/entitlement")
    return json({ level, ends, entitled, product, now });
  if (courseRoute) {
    if (!preview && !entitled && !(courseRoute === "records" && !post))
      return invalid();
    return course(
      courseEnv,
      courseRoute,
      post ? await read() : null,
      uid,
      admin,
      params,
      entitled || preview,
    );
  }
  if (item)
    return (item.access === "FREE" || entitled) &&
      can("lesson", level, admin, String(item.access))
      ? json(item)
      : invalid();
  if (path === "/api/activity" && post) {
    const lesson = z
      .int()
      .min(1)
      .max(3)
      .parse(await read());
    await sql(
      "INSERT INTO activity(uid,lesson) VALUES(?,?)",
      uid,
      lesson,
    ).run();
    return json(true);
  }
  if (path === "/api/progress" && post) {
    await sql(
      "INSERT OR REPLACE INTO progress VALUES(?,?,?)",
      uid,
      product,
      JSON.stringify(progress.parse(await read())),
    ).run();
    return json(true);
  }
  if (path === "/api/me" || (path === "/api/trial" && post)) {
    const stored = await sql(
      "SELECT data FROM progress WHERE uid=? AND product=?",
      uid,
      product,
    ).first<string>("data");
    return json({
      role: admin ? "PLATFORM_OWNER" : user.role,
      profile: user.profile,
      consent: user.consent,
      state: level,
      now,
      ends,
      progress: stored ? JSON.parse(stored) : null,
    });
  }
  return invalid(404);
}
export default {
  async scheduled(_controller: ScheduledController, env: Env) {
    await sweep(env);
  },
  async fetch(req: Request, env: Env, ctx?: ExecutionContext) {
    try {
      const response = await serve(req, env);
      if (
        ctx &&
        new URL(req.url).pathname === "/api/webhooks/asaas" &&
        response.ok
      )
        ctx.waitUntil(reconcile(env));
      if (!new URL(req.url).pathname.startsWith("/api/")) return response;
      const wrapped = new Response(response.body, response);
      wrapped.headers.set("X-Request-ID", crypto.randomUUID());
      wrapped.headers.set("Cache-Control", "private, no-store");
      return wrapped;
    } catch (e) {
      const status =
        e instanceof z.ZodError || e instanceof SyntaxError
          ? 400
          : e instanceof Error && ["401", "403", "413"].includes(e.message)
            ? Number(e.message)
            : 503;
      if (status === 503) {
        try {
          await env.DB.prepare(
            "INSERT INTO security_events(event) VALUES('service_unavailable')",
          ).run();
        } catch {
          console.error("Falha de persistência de evento");
        }
      }
      return invalid(status);
    }
  },
};
