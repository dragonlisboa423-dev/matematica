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
  invoiceUrl: z.string().nullish(),
  netValue: z.number().nonnegative().nullish(),
  billingType: identifier.nullish(),
  refunds: z.array(z.unknown()).nullish(),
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
    !!env.APP_BASE_URL &&
    !!env.ASAAS_API_KEY &&
    !env.ASAAS_API_KEY.startsWith("$aact_prod_") &&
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
  const q = (sql: string, ...args: (string | number | null)[]) =>
    db.prepare(sql).bind(...args);
  try {
    const p = paymentSchema.parse(
      await asaas(env, "/payments/" + identifier.parse(job.payment)),
    );
    const subscription = await q(
      `SELECT s.uid,s.amount FROM contracts s JOIN billing_customers c ON c.uid=s.uid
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
        `INSERT INTO invoice_details(payment,url,method,net,confirmed,checked)
      SELECT payment,?,?,?,CASE WHEN status IN('RECEIVED','CONFIRMED') THEN unixepoch() END,unixepoch()
      FROM billing_payments WHERE payment=? AND subscription=? AND EXISTS(SELECT 1 FROM webhook_inbox WHERE event=? AND lease=?)
      ON CONFLICT(payment) DO UPDATE SET url=coalesce(excluded.url,url),method=excluded.method,net=coalesce(excluded.net,net),confirmed=coalesce(confirmed,excluded.confirmed),checked=excluded.checked`,
        safeInvoice(p.invoiceUrl),
        p.billingType ?? null,
        p.netValue == null ? null : Math.round(100 * p.netValue),
        p.id,
        p.subscription,
        job.event,
        lease,
      ),
      q(
        `UPDATE billing_subscriptions SET invoice=NULL,status=(SELECT status FROM billing_payments WHERE subscription=? ORDER BY starts DESC,updated DESC LIMIT 1)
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
  input?: unknown,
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
  let current = await read();
  const summary = async (s: Subscription | null) => {
    const history = (
      await db
        .prepare(
          `SELECT p.starts,p.ends,p.status,p.amount,i.method,CASE WHEN c.status!='CANCELED' THEN i.url END url FROM billing_payments p JOIN contracts c ON c.provider=p.subscription LEFT JOIN invoice_details i USING(payment) WHERE c.uid=? AND c.product=? ORDER BY p.starts DESC,p.updated DESC LIMIT 100`,
        )
        .bind(...args)
        .all<{
          starts: number;
          ends: number;
          status: string;
          url: string | null;
        }>()
    ).results;
    const now = Math.floor(Date.now() / 1000);
    const paidUntil = await db
      .prepare(
        "SELECT max(ends) end FROM entitlement_ledger WHERE uid=? AND product=? AND active=1 AND starts<=? AND ends>?",
      )
      .bind(...args, now, now)
      .first<number>("end");
    const status = s?.status ?? "NONE";
    const invoice = await db
      .prepare(
        "SELECT i.url FROM invoice_details i JOIN billing_payments p USING(payment) WHERE p.subscription=? AND p.status IN ('PENDING','OVERDUE') ORDER BY p.starts DESC LIMIT 1",
      )
      .bind(s?.provider ?? "")
      .first<string>("url");
    return response({
      enabled: true,
      hasCustomer: !!(await db
        .prepare("SELECT 1 FROM billing_customers WHERE uid=?")
        .bind(uid)
        .first()),
      status,
      access: paidUntil
        ? "ACTIVE"
        : status === "CANCELED"
          ? "CANCELED"
          : status === "OVERDUE"
            ? "PAST_DUE"
            : status === "REFUNDED" || status.startsWith("CHARGEBACK")
              ? "REVOKED"
              : history.some((r) => r.ends <= now)
                ? "EXPIRED"
                : status === "NONE"
                  ? "NONE"
                  : "PENDING",
      paidUntil,
      now,
      history: history.map(({ url, ...row }) => ({
        ...row,
        url: safeInvoice(url),
      })),
      invoice:
        status === "CANCELED" ? null : safeInvoice(invoice ?? s?.invoice),
    });
  };
  if (action === "status" && !post) return summary(current);
  if (!post) return response({}, 405);
  if (action === "cancel" && current?.provider) {
    if (current.status !== "CANCELED") {
      z.object({ deleted: z.literal(true) }).parse(
        await asaas(
          env,
          "/subscriptions/" + identifier.parse(current.provider),
          "DELETE",
        ),
      );
      await db.batch([
        db
          .prepare(
            "UPDATE billing_subscriptions SET status='CANCELED',invoice=NULL WHERE provider=?",
          )
          .bind(current.provider),
        db
          .prepare(
            "INSERT OR IGNORE INTO contract_history VALUES(?,?,unixepoch())",
          )
          .bind(current.reference, brand.product),
      ]);
    }
    return summary(await read());
  }
  if (action !== "checkout") return response({}, 404);
  const form = z
    .object({
      method: z
        .enum(["UNDEFINED", "PIX", "BOLETO", "CREDIT_CARD"])
        .default("UNDEFINED"),
      payer: z
        .strictObject({
          name: z.string().trim().min(3).max(100),
          cpfCnpj: z.string().regex(/^(?:\d{11}|\d{14})$/),
        })
        .optional(),
      accept: z.literal(true),
    })
    .strict()
    .parse(input);
  if (current?.status === "CANCELED") {
    // Keep the provider key and foreign keys for late refunds. Free only the current slot.
    const moved = await db
      .prepare(
        `UPDATE billing_subscriptions SET product='archived/'||reference WHERE uid=? AND product=? AND status='CANCELED' AND reference=? AND EXISTS(SELECT 1 FROM contract_history WHERE reference=billing_subscriptions.reference) AND NOT EXISTS(SELECT 1 FROM entitlement_ledger WHERE uid=? AND product=? AND active=1 AND ends>?)`,
      )
      .bind(...args, current.reference, ...args, Math.floor(Date.now() / 1000))
      .run();
    if (!moved.meta.changes) return response({}, 409);
    current = null;
  }
  let customer = await db
    .prepare("SELECT provider FROM billing_customers WHERE uid=?")
    .bind(uid)
    .first<string>("provider");
  if (!customer) {
    if (!form.payer) return response({ error: "CUSTOMER_REQUIRED" }, 409);
    const ref = crypto.randomUUID();
    const claim = await db
      .prepare(
        "INSERT OR IGNORE INTO customer_requests(uid,reference) VALUES(?,?)",
      )
      .bind(uid, ref)
      .run();
    const schema = z.object({ id: identifier, externalReference: z.string() });
    if (claim.meta.changes) {
      const c = schema.parse(
        await asaas(env, "/customers", "POST", {
          ...form.payer,
          externalReference: ref,
          notificationDisabled: true,
        }),
      );
      if (c.externalReference !== ref) throw Error("503");
      customer = c.id;
    } else {
      const pending = await db
        .prepare("SELECT reference FROM customer_requests WHERE uid=?")
        .bind(uid)
        .first<string>("reference");
      if (!pending) return response({}, 409);
      const matches = z
        .object({ data: z.array(schema) })
        .parse(
          await asaas(
            env,
            "/customers?" + new URLSearchParams({ externalReference: pending }),
          ),
        )
        .data.filter((c) => c.externalReference === pending);
      if (matches.length !== 1)
        return response({ error: "CHECK_CUSTOMER" }, 409);
      customer = matches[0].id;
    }
    await db
      .prepare(
        "INSERT INTO billing_customers VALUES(?,?) ON CONFLICT(uid) DO NOTHING",
      )
      .bind(uid, customer)
      .run();
    if (
      (await db
        .prepare("SELECT provider FROM billing_customers WHERE uid=?")
        .bind(uid)
        .first("provider")) !== customer
    )
      throw Error("503");
  }
  const reference = crypto.randomUUID();
  const insert = await db
    .prepare(
      "INSERT INTO billing_subscriptions(uid,product,reference,status,amount) VALUES(?,?,?,'CREATING',?) ON CONFLICT(uid,product) DO NOTHING",
    )
    .bind(...args, reference, brand.monthly)
    .run();
  let provider = current?.provider;
  if (insert.meta.changes) {
    const subscription = z
      .object({
        id: identifier,
        customer: z.literal(customer),
        value: z.literal(brand.monthly / 100),
        externalReference: z.literal(reference),
      })
      .parse(
        await asaas(env, "/subscriptions", "POST", {
          customer,
          billingType: form.method,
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
  if (!provider || current?.invoice) return summary(await read());
  const data = z
    .object({
      data: z.array(
        z.object({
          invoiceUrl: z.string().url().nullish(),
          status: identifier,
          value: z.number(),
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
    (i) =>
      i.subscription === provider &&
      i.customer === customer &&
      i.value === brand.monthly / 100 &&
      ["PENDING", "OVERDUE"].includes(i.status),
  );
  if (invoice?.invoiceUrl && safeInvoice(invoice.invoiceUrl)) {
    await db
      .prepare(
        "UPDATE billing_subscriptions SET invoice=? WHERE provider=? AND status='PENDING'",
      )
      .bind(invoice.invoiceUrl, provider)
      .run();
  }
  return summary(await read());
}

function safeInvoice(raw?: string | null) {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.origin === "https://sandbox.asaas.com" &&
      !u.username &&
      !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}

// Poll a bounded rotating sample. Use the same canonical lookup as a webhook.
export async function sweep(env: Env) {
  if (!enabled(env)) return;
  const db = env.DB;
  const slot = Math.floor(Date.now() / 60000);
  await db
    .prepare(
      "INSERT OR IGNORE INTO billing_checks(provider) SELECT provider FROM billing_subscriptions WHERE provider IS NOT NULL",
    )
    .run();
  const due = await db
    .prepare(
      "UPDATE billing_checks SET checked=unixepoch() WHERE provider IN(SELECT provider FROM billing_checks WHERE checked<=unixepoch()-900 ORDER BY checked,provider LIMIT 3) RETURNING provider",
    )
    .all<{ provider: string }>();
  for (const { provider } of due.results) {
    try {
      const payments = z
        .object({
          data: z.array(
            z.object({
              id: identifier,
              subscription: identifier,
              status: identifier,
            }),
          ),
        })
        .parse(
          await asaas(
            env,
            "/subscriptions/" +
              identifier.parse(provider) +
              "/payments?limit=10",
          ),
        );
      for (const p of payments.data) {
        if (p.subscription !== provider) continue;
        await db
          .prepare(
            `INSERT OR IGNORE INTO webhook_inbox(event,payment,kind,digest)
 SELECT ?,?,'POLL','internal' WHERE NOT EXISTS(SELECT 1 FROM webhook_inbox WHERE payment=? AND status IN('PENDING','RUNNING','REVIEW'))
 AND NOT EXISTS(SELECT 1 FROM billing_payments WHERE payment=? AND status=?)`,
          )
          .bind("poll:" + slot + ":" + p.id, p.id, p.id, p.id, p.status)
          .run();
      }
    } catch {
      await db
        .prepare(
          "INSERT INTO security_events(event) VALUES('asaas_poll_failed')",
        )
        .run();
    }
  }
  for (let n = 0; n < 4; n++) await reconcile(env);
}
