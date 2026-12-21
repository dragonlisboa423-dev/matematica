import { z } from "zod";
import { offer as brand } from "./offer";
import type { Env } from "./identity";

const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const message = z.object({
  id: identifier,
  event: identifier,
  payment: z.object({ id: identifier }),
});
const paymentSchema = z.object({
  id: identifier,
  customer: identifier,
  subscription: identifier,
  status: identifier,
  value: z.number().positive(),
  dueDate: z.string().date(),
  currency: z.literal("BRL").optional(),
  refunds: z.array(z.unknown()).optional(),
});
const response = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const base = "https://api-sandbox.asaas.com/v3";
export function enabled(env: Env) {
  return (
    env.BILLING_ENABLED === "sandbox" &&
    env.ENVIRONMENT === "sandbox" &&
    env.ASAAS_ENV === "sandbox" &&
    !!env.ASAAS_API_KEY &&
    !!env.ASAAS_WEBHOOK_TOKEN &&
    env.ASAAS_WEBHOOK_TOKEN !== env.ASAAS_API_KEY
  );
}
async function asaas(env: Env, path: string, method = "GET", body?: object) {
  const res = await fetch(base + path, {
    method,
    headers: {
      access_token: env.ASAAS_API_KEY!,
      "Content-Type": "application/json",
      "User-Agent": "Trilhume-Sandbox/1",
    },
    body: body && JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw Error("503");
  return res.json();
}

export async function acceptWebhook(req: Request, env: Env) {
  if (!enabled(env)) return response({}, 404);
  if (req.method !== "POST") return response({}, 405);
  if (req.headers.get("asaas-access-token") !== env.ASAAS_WEBHOOK_TOKEN)
    return response({}, 401);
  if (Number(req.headers.get("content-length")) > 65536)
    return response({}, 413);
  const bytes = await req.arrayBuffer();
  if (bytes.byteLength > 65536) return response({}, 413);
  const event = message.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
  if (!event.success) return response({}, 400);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const digest = Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
  const { id, payment, event: kind } = event.data;
  await env.DB.prepare(
    "INSERT INTO webhook_inbox(event,payment,kind,digest) VALUES(?,?,?,?) ON CONFLICT(event) DO NOTHING",
  )
    .bind(id, payment.id, kind, digest)
    .run();
  return response({ accepted: true });
}

export function monthlyPeriod(date: string) {
  const d = new Date(date + "T00:00:00Z");
  const start = d.getTime() / 1000;
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return [start, d.getTime() / 1000];
}

export async function reconcile(env: Env) {
  if (!enabled(env)) return;
  const db = env.DB;
  const lease = crypto.randomUUID();
  const job = await db
    .prepare(
      `UPDATE webhook_inbox SET status='RUNNING',attempts=attempts+1,lease=?,available=unixepoch()+60
 WHERE event=(SELECT event FROM webhook_inbox WHERE status IN('PENDING','RUNNING') AND available<=unixepoch()
 ORDER BY available,rowid LIMIT 1) RETURNING event,payment,attempts`,
    )
    .bind(lease)
    .first<{ event: string; payment: string; attempts: number }>();
  if (!job) return;
  const q = (sql: string, ...args: (string | number)[]) =>
    db.prepare(sql).bind(...args);
  try {
    const p = paymentSchema.parse(
      await asaas(env, "/payments/" + identifier.parse(job.payment)),
    );
    const subscription = await q(
      `SELECT s.uid,s.amount FROM billing_subscriptions s JOIN billing_customers c ON c.uid=s.uid
 WHERE s.provider=? AND c.provider=? AND s.product=?`,
      p.subscription,
      p.customer,
      brand.product,
    ).first<{ uid: string; amount: number }>();
    if (
      !subscription ||
      p.id !== job.payment ||
      p.value !== subscription.amount / 100 ||
      subscription.amount !== brand.monthly
    )
      throw Error("invalid binding");
    const [start, end] = monthlyPeriod(p.dueDate);
    const state =
      p.refunds?.length && p.status !== "REFUNDED" ? "REVIEW" : p.status;
    // Cada pagamento tem um único período. Um estorno integral é terminal.
    await db.batch([
      q(
        `INSERT INTO billing_payments SELECT ?,?,?,'BRL',?,?,?,unixepoch()
 WHERE EXISTS(SELECT 1 FROM webhook_inbox WHERE event=? AND lease=?)
 ON CONFLICT(payment) DO UPDATE SET status=excluded.status,updated=unixepoch()
 WHERE billing_payments.subscription=excluded.subscription AND billing_payments.status NOT IN ('REFUNDED','CHARGEBACK_REQUESTED','CHARGEBACK_DISPUTE')
 AND NOT(billing_payments.status='RECEIVED' AND excluded.status='CONFIRMED') AND NOT(billing_payments.status IN('RECEIVED','CONFIRMED') AND excluded.status IN('PENDING','OVERDUE'))`,
        p.id,
        p.subscription,
        subscription.amount,
        state,
        start,
        end,
        job.event,
        lease,
      ),
      q(
        `INSERT INTO entitlement_ledger SELECT payment,?,?,starts,ends,status IN('CONFIRMED','RECEIVED') FROM billing_payments WHERE payment=? AND subscription=?
 ON CONFLICT(payment) DO UPDATE SET active=excluded.active`,
        subscription.uid,
        brand.product,
        p.id,
        p.subscription,
      ),
      ...(brand.institutions && brand.commission > 0
        ? [
            q(
              `INSERT INTO commissions SELECT p.payment,c.institution,cast(round(p.amount*?) as integer),
 CASE WHEN p.status='RECEIVED' THEN 'PROVISIONAL' ELSE 'REVERSED' END FROM billing_payments p
 JOIN referrals r ON r.uid=? JOIN referral_codes c ON c.code=r.code
 WHERE p.payment=? AND p.subscription=? AND (p.status='RECEIVED' OR EXISTS(SELECT 1 FROM commissions WHERE payment=p.payment))
 ON CONFLICT(payment) DO UPDATE SET status=excluded.status`,
              brand.commission,
              subscription.uid,
              p.id,
              p.subscription,
            ),
          ]
        : []),
      q(
        `UPDATE billing_subscriptions SET status=(SELECT status FROM billing_payments WHERE subscription=? ORDER BY starts DESC,updated DESC LIMIT 1)
         WHERE provider=? AND status!='CANCELED' AND EXISTS(SELECT 1 FROM billing_payments WHERE subscription=?)`,
        p.subscription,
        p.subscription,
        p.subscription,
      ),
      q(
        "INSERT INTO reconciliation_runs(event,result) SELECT event,? FROM webhook_inbox WHERE event=? AND lease=?",
        state,
        job.event,
        lease,
      ),
      q(
        "UPDATE webhook_inbox SET status='DONE',lease=NULL WHERE event=? AND lease=?",
        job.event,
        lease,
      ),
    ]);
  } catch {
    await q(
      "UPDATE webhook_inbox SET status=?,lease=NULL,available=unixepoch()+? WHERE event=? AND lease=?",
      job.attempts >= 6 ? "REVIEW" : "PENDING",
      Math.min(3600, 2 ** job.attempts * 15),
      job.event,
      lease,
    ).run();
  }
}

type Subscription = {
  reference: string;
  provider: string | null;
  status: string;
  invoice: string | null;
};
export async function billing(
  env: Env,
  uid: string,
  action: string,
  post: boolean,
) {
  if (!enabled(env))
    return response({ enabled: false }, action === "status" ? 200 : 404);
  const db = env.DB;
  const args = [uid, brand.product];
  const read = () =>
    db
      .prepare(
        "SELECT reference,provider,status,invoice FROM billing_subscriptions WHERE uid=? AND product=?",
      )
      .bind(...args)
      .first<Subscription>();
  const current = await read();
  const summary = (s: Subscription | null) =>
    response({
      enabled: true,
      status: s?.status ?? "NONE",
      invoice: s?.status === "CANCELED" ? null : s?.invoice,
    });
  if (action === "status" && !post) return summary(current);
  if (!post) return response({}, 405);
  if (action === "cancel" && current?.provider) {
    if (current.status !== "CANCELED") {
      await asaas(
        env,
        "/subscriptions/" + identifier.parse(current.provider),
        "DELETE",
      );
      await db
        .prepare(
          "UPDATE billing_subscriptions SET status='CANCELED',invoice=NULL WHERE provider=?",
        )
        .bind(current.provider)
        .run();
    }
    return summary(await read());
  }
  if (action !== "checkout") return response({}, 404);
  const customer = await db
    .prepare("SELECT provider FROM billing_customers WHERE uid=?")
    .bind(uid)
    .first<string>("provider");
  if (!customer) return response({ error: "CUSTOMER_REQUIRED" }, 409);
  const reference = crypto.randomUUID();
  const insert = await db
    .prepare(
      "INSERT INTO billing_subscriptions(uid,product,reference,status,amount) VALUES(?,?,?,'CREATING',?) ON CONFLICT(uid,product) DO NOTHING",
    )
    .bind(...args, reference, brand.monthly)
    .run();
  let provider = current?.provider;
  if (insert.meta.changes) {
    const subscription = z.object({ id: identifier }).parse(
      await asaas(env, "/subscriptions", "POST", {
        customer,
        billingType: "UNDEFINED",
        cycle: brand.cycle,
        value: brand.monthly / 100,
        nextDueDate: new Date().toISOString().slice(0, 10),
        externalReference: reference,
      }),
    );
    provider = subscription.id;
    await db
      .prepare(
        "UPDATE billing_subscriptions SET provider=?,status='PENDING' WHERE reference=?",
      )
      .bind(provider, reference)
      .run();
  }
  if (!provider && current?.status === "CREATING") {
    const query = new URLSearchParams({
      customer,
      externalReference: current.reference,
    });
    const match = z
      .object({
        data: z.array(
          z.object({
            id: identifier,
            customer: identifier,
            externalReference: z.string().nullable(),
            value: z.number(),
          }),
        ),
      })
      .parse(await asaas(env, "/subscriptions?" + query));
    const found = match.data.filter(
      (s) =>
        s.customer === customer &&
        s.externalReference === current.reference &&
        s.value === brand.monthly / 100,
    );
    if (found.length === 1) {
      provider = found[0].id;
      await db
        .prepare(
          "UPDATE billing_subscriptions SET provider=?,status='PENDING' WHERE reference=? AND provider IS NULL",
        )
        .bind(provider, current.reference)
        .run();
    }
  }
  if (!provider || current?.status === "CANCELED" || current?.invoice)
    return summary(await read());
  const data = z
    .object({
      data: z.array(
        z.object({
          invoiceUrl: z.string().url(),
          customer: identifier,
          subscription: identifier,
        }),
      ),
    })
    .parse(
      await asaas(
        env,
        "/subscriptions/" + identifier.parse(provider) + "/payments",
      ),
    );
  const invoice = data.data.find(
    (i) => i.subscription === provider && i.customer === customer,
  );
  if (
    invoice &&
    new URL(invoice.invoiceUrl).origin === "https://sandbox.asaas.com"
  ) {
    await db
      .prepare(
        "UPDATE billing_subscriptions SET invoice=? WHERE provider=? AND status='PENDING'",
      )
      .bind(invoice.invoiceUrl, provider)
      .run();
  }
  return summary(await read());
}
