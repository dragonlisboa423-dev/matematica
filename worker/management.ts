import { offer } from "./offer";
import { z } from "zod";
import type { Env } from "./identity";
import { enabled, reconcile } from "./payments";

export async function management(
  env: Env,
  path: string,
  uid: string,
  role: string,
  consent: boolean,
  admin: boolean,
  fresh: boolean,
  params: URLSearchParams,
  post: boolean,
  read: () => Promise<unknown>,
) {
  const q = (s: string, ...args: (string | number)[]) =>
    env.DB.prepare(s).bind(...args);
  const rows = async (s: string, ...args: (string | number)[]) =>
    (await q(s, ...args).all()).results;
  const json = (value: unknown, status = 200) =>
    Response.json(value, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const deny = (code = 403) => json({}, code);
  if (path === "/api/me/progress" && !post) {
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .max(1000000)
      .parse(params.get("cursor") ?? 0);
    const items = await rows(
      `SELECT p.topic,t.title,a.url,l.year,p.last_seen,p.review_at,
 (SELECT count(*) FROM exercise_attempts WHERE uid=p.uid AND topic=p.topic) attempts,
 (SELECT count(*) FROM editorial_attempts WHERE uid=p.uid AND topic=p.topic AND outcome='correct') correct
 FROM user_topic_progress p JOIN curriculum_topics t ON t.id=p.topic JOIN topic_aliases a ON a.topic=t.id
 JOIN course_lessons m ON m.id=t.lesson JOIN course_units l ON l.id=m.unit
 WHERE p.uid=? ORDER BY p.review_at,p.topic LIMIT 21 OFFSET ?`,
      uid,
      offset,
    );
    const skills = await rows(
      "SELECT substr(topic,1,1) year,skill,count(*) items,sum(outcome='incorrect') errors,sum(outcome='review') pending FROM student_skills WHERE uid=? GROUP BY year,skill ORDER BY errors DESC,pending DESC,year,skill LIMIT 50",
      uid,
    );
    return json({
      items: items.slice(0, 20),
      next: items.length > 20 ? offset + 20 : null,
      skills,
    });
  }
  if (
    !offer.institutions &&
    ["/api/institution", "/api/referral"].includes(path)
  )
    return deny(404);
  if (path === "/api/referral" && post) {
    if (role !== "STUDENT" || admin || !consent) return deny();
    const { code } = z
      .strictObject({
        code: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_-]{3,40}$/),
      })
      .parse(await read());
    await q(
      `INSERT INTO referrals(uid,code) SELECT ?,code FROM referral_codes WHERE code=? AND enabled=1
 AND NOT EXISTS(SELECT 1 FROM billing_subscriptions WHERE uid=?) ON CONFLICT(uid) DO NOTHING`,
      uid,
      code,
      uid,
    ).run();
    return (await q(
      "SELECT code FROM referrals WHERE uid=? AND code=?",
      uid,
      code,
    ).first())
      ? json(true)
      : deny(409);
  }
  if (path === "/api/institution" && !post) {
    if (role !== "INSTITUTION_MANAGER") return deny();
    const id = await q(
      "SELECT institution FROM institution_managers WHERE uid=?",
      uid,
    ).first<string>("institution");
    if (!id) return deny();
    return json({
      codes: await rows(
        "SELECT code FROM referral_codes WHERE institution=? AND enabled=1",
        id,
      ),
      totals: await rows(
        "SELECT status,count(*) quantity,sum(amount) cents FROM commissions WHERE institution=? GROUP BY status",
        id,
      ),
    });
  }
  if (!path.startsWith("/api/operations/") || !admin) return deny();
  if (!fresh) return deny(401);
  if (path === "/api/operations/status" && !post) {
    return json({
      revisoes: await rows(
        "SELECT stage,count(*) total FROM topic_revisions GROUP BY stage",
      ),
      relatos: await rows(
        "SELECT lesson,reason,created FROM course_reports WHERE reason LIKE 'Problema no recurso %' ORDER BY created DESC LIMIT 30",
      ),
      cobrancas: await rows(
        "SELECT status,count(*) quantidade,sum(amount) centavos FROM billing_payments GROUP BY status",
      ),
      eventos: await rows(
        "SELECT status,count(*) total,max(attempts) tentativas FROM webhook_inbox GROUP BY status",
      ),
      conciliacoes: await rows(
        "SELECT result,count(*) total FROM reconciliation_runs GROUP BY result",
      ),
    });
  }
  if (path === "/api/operations/reconcile" && post) {
    if (!enabled(env)) return deny(503);
    await q(
      "INSERT INTO audit(actor,action,target,reason) VALUES(?,'reconcile','sandbox','Reprocessar fila disponível')",
      uid,
    ).run();
    await reconcile(env);
    return json(true);
  }
  if (path !== "/api/operations/topic") return deny(404);
  const topic = z
    .string()
    .regex(/^[1-36789]-\d{1,2}t\d{1,2}$/)
    .parse(params.get("id"));
  if (!post) {
    const revision = await q(
      "SELECT topic,revision,stage,body FROM topic_revisions WHERE topic=? ORDER BY revision DESC LIMIT 1",
      topic,
    ).first<{ topic: string; revision: number; stage: string; body: string }>();
    if (!revision) return deny(404);
    return json({ ...revision, body: JSON.parse(revision.body) });
  }
  const change = z
    .strictObject({
      revision: z.int().positive(),
      decision: z.enum([
        "IN_REVIEW",
        "DRAFT",
        "APPROVED",
        "PUBLISHED",
        "ARCHIVED",
      ]),
      reason: z.string().trim().min(8).max(500),
      human: z.literal(true),
    })
    .parse(await read());
  const from = {
    IN_REVIEW: "DRAFT",
    DRAFT: "IN_REVIEW",
    APPROVED: "IN_REVIEW",
    PUBLISHED: "APPROVED",
    ARCHIVED: "PUBLISHED",
  }[change.decision];
  // Only a separately validated private import may pass the human approval gate.
  const result = await q(
    `INSERT INTO topic_reviews(topic,revision,actor,decision,reason)
 SELECT topic,revision,?,?,? FROM topic_revisions WHERE topic=? AND revision=? AND stage=?
 AND revision=(SELECT max(revision) FROM topic_revisions WHERE topic=?)
 AND (?=0 OR (revision>=2 AND json_extract(body,'$.validation.status')='AUTO_VALIDATED'
 AND json_array_length(body,'$.exercises')=35 AND json_array_length(body,'$.assessment')=5
 AND json_array_length(body,'$.resources')>=5
 AND NOT EXISTS(SELECT 1 FROM json_each(body,'$.resources') WHERE coalesce(json_extract(value,'$.status'),'')!='VERIFIED')))`,
    uid,
    change.decision,
    change.reason,
    topic,
    change.revision,
    from,
    topic,
    Number(["APPROVED", "PUBLISHED"].includes(change.decision)),
  ).run();
  return result.meta.changes ? json(true) : deny(409);
}
