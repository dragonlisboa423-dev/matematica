import { reconcile, monthlyPeriod, sweep } from "../worker/payments";
import { test, expect, vi, beforeEach, afterEach } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../worker";
import { identify, type Env } from "../worker/identity";
import { trialSQL, trialArgs, state } from "../worker/access";
vi.mock("../worker/identity", () => ({ identify: vi.fn() }));
let db: DatabaseSync, env: Env;
const start = 1800000000;
const call = (path: string, data?: unknown, authenticated = false) =>
  worker.fetch(
    new Request("http://localhost/api/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        ...(authenticated ? { Authorization: "Bearer fixture" } : {}),
        origin: "http://localhost",
        "Content-Type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
    }),
    env,
  );
function login(uid = "a", mfa = false) {
  vi.mocked(identify).mockResolvedValue({ uid, auth: start - 10, mfa });
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(start * 1000);
  db = new DatabaseSync(":memory:");
  for (const file of [
    "0001_catalog",
    "0002_access",
    "0003_security",
    "0004_groups",
    "0005_course",
    "0006_history",
    "0007_editorial",
    "0008_learning",
    "0009_sandbox",
    "0010_review",
    "0011_feedback",
    "0012_launch",
  ])
    db.exec(readFileSync("database/migrations/" + file + ".sql", "utf8"));
  db.exec(
    "INSERT INTO users(uid,profile,consent) VALUES('a','{}',1),('b','{}',1); INSERT INTO materials(id,access,status,body) VALUES('paid','PREMIUM','PUBLISHED','privado'),('open','FREE','PUBLISHED','livre')",
  );
  env = {
    TRILHUME_OWNER_UID: "owner",
    DB: {
      batch: async (ops: { run: () => unknown }[]) => {
        db.exec("BEGIN");
        try {
          const result = await Promise.all(ops.map((op) => op.run()));
          db.exec("COMMIT");
          return result;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      },
      prepare(q: string) {
        const stmt = db.prepare(q);
        return {
          run: async () => stmt.run(),
          all: async () => ({ results: stmt.all() }),
          bind(...args: string[]) {
            return {
              first: (key?: string) => {
                const r = stmt.get(...args);
                return key ? r?.[key] : r;
              },
              run: () => ({ meta: stmt.run(...args) }),
              all: () => ({ results: stmt.all(...args) }),
            };
          },
        };
      },
    },
  } as unknown as Env;
  login();
});
afterEach(() => {
  db.close();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const paid = "material?id=paid";
test("visitante acessa gratuito e não premium", async () => {
  vi.mocked(identify).mockRejectedValue(Error("401"));
  expect((await call("material?id=open")).status).toBe(200);
  expect((await call(paid)).status).toBe(401);
});
test("início explícito, repetição, fronteira e preservação", async () => {
  expect((await call(paid)).status).toBe(403);
  expect((await call("trial", {})).status).toBe(200);
  expect((await call("trial", {})).status).toBe(409);
  const progress = {
    done: [1],
    history: [1],
    stars: [],
    answers: [true],
    scores: [],
  };
  expect((await call("progress", progress)).status).toBe(200);
  for (const delta of [1, 604799, 604800, 604801]) {
    vi.setSystemTime((start + delta) * 1000);
    expect((await call(paid)).status).toBe(delta < 604800 ? 200 : 403);
  }
  expect(await (await call("me")).json()).toMatchObject({
    state: "EXPIRED",
    progress,
  });
  expect((await call("trial", {})).status).toBe(409);
});
test("duas solicitações concorrentes", async () => {
  expect(
    (await Promise.all([call("trial", {}), call("trial", {})]))
      .map((r) => r.status)
      .sort(),
  ).toEqual([200, 409]);
});
test("consentimento ausente", () => {
  db.exec("UPDATE users SET consent=0");
  expect(
    db.prepare(trialSQL).run(...trialArgs("a", start, start)).changes,
  ).toBe(0);
});
test.each(["ACTIVE", "PAST_DUE", "CANCELED"])("assinatura %s", async (s) => {
  db.prepare(
    "INSERT INTO entitlements VALUES('e','a','matematica','subscription',?,?,NULL)",
  ).run(s, start + 10);
  expect((await call(paid)).status).toBe(s === "PAST_DUE" ? 403 : 200);
  expect(state(start + 10, null, [{ state: s, until: start + 10 }])).not.toBe(
    "ACTIVE",
  );
});
test.each(["STUDENT", "TEACHER", "INSTITUTION_MANAGER"])(
  "nega %s",
  async (role) => {
    db.prepare("UPDATE users SET role=?").run(role);
    login("a", true);
    expect((await call("admin/usuarios")).status).toBe(403);
  },
);
test("proprietária, MFA, configuração e revogação", async () => {
  login("owner");
  expect((await call("admin/usuarios")).status).toBe(403);
  login("owner", true);
  expect((await call("admin/usuarios")).status).toBe(200);
  env.TRILHUME_OWNER_UID = undefined;
  expect((await call("admin/usuarios")).status).toBe(403);
  env.TRILHUME_OWNER_UID = "owner";
  await call("logout", {});
  expect((await call("admin/usuarios")).status).toBe(401);
});
test("provedor indisponível", async () => {
  vi.mocked(identify).mockRejectedValue(Error());
  expect((await call(paid)).status).toBe(503);
});
test("banco indisponível", async () => {
  env.DB = {
    prepare: () => ({
      run: async () => {
        throw Error();
      },
    }),
  } as unknown as D1Database;
  expect((await call(paid)).status).toBe(503);
});
test("IA desligada sem afetar catálogo", async () => {
  expect((await call("ai")).status).toBe(503);
  expect((await call("library")).status).toBe(200);
});
test("isolamento de progresso", async () => {
  db.exec("INSERT INTO progress VALUES('b','matematica','{}')");
  expect(await (await call("me?uid=b")).json()).toMatchObject({
    progress: null,
  });
  expect((await call("progress", { uid: "b" })).status).toBe(400);
});
test("fluxo editorial exige revisão, preserva versões e bloqueia o arquivo", async () => {
  login("owner", true);
  db.exec(
    "INSERT INTO curriculum_nodes(id,title,slug,type) VALUES('root','Raiz','root','disciplina')",
  );
  const publish = (status: string) =>
    call("admin/conteudos", {
      reason: "revisão humana",
      action: "salvar",
      confirm: true,
      target: "teste",
      data: {
        id: "teste",
        node: "root",
        title: "Título",
        body: "texto",
        kind: "Aula",
        access: "PREMIUM",
        position: 1,
        status,
      },
    });
  expect((await publish("PUBLISHED")).status).toBe(409);
  for (const s of ["DRAFT", "APPROVED", "PUBLISHED"])
    expect((await publish(s)).status).toBe(200);
  login("a");
  expect((await call("material?id=teste")).status).toBe(403);
  await call("trial", {});
  expect((await call("material?id=teste")).status).toBe(200);
  login("owner", true);
  expect((await publish("ARCHIVED")).status).toBe(200);
  expect((await call("material?id=teste")).status).toBe(404);
  expect(db.prepare("SELECT count(*) n FROM versions").get()?.n).toBe(4);
});
test("cortesia, suspensão, auditoria e confirmação", async () => {
  login("owner", true);
  const change = (action: string, confirm = true) =>
    call("admin/usuarios", {
      action,
      confirm,
      target: "a",
      reason: "verificação local",
    });
  expect((await change("cortesia", false)).status).toBe(400);
  expect((await change("cortesia")).status).toBe(200);
  login();
  expect((await call(paid)).status).toBe(200);
  login("owner", true);
  expect((await change("suspender")).status).toBe(200);
  expect(db.prepare("SELECT count(*) n FROM audit").get()?.n).toBe(2);
  login();
  expect((await call(paid)).status).not.toBe(200);
});
function courseData() {
  const lesson = {
    id: "6-1",
    title: "Números",
    formula: "10",
    theory: "Dez unidades formam uma dezena.",
    example: "20 são duas dezenas.",
    mistake: "Observe a posição.",
  };
  db.prepare("INSERT INTO course_units VALUES('u',6,'Números',1)").run();
  db.prepare(
    "INSERT INTO course_lessons(id,unit,body,revision) VALUES('6-1','u',?,1)",
  ).run(JSON.stringify(lesson));
  db.prepare("INSERT INTO course_items VALUES('6-1-1','6-1','numeric',?)").run(
    JSON.stringify({
      id: "6-1-1",
      lesson: "6-1",
      prompt: "Quantas dezenas em 30?",
      answer: 3,
      solution: "Divida trinta por dez.",
    }),
  );
}
test("controle editorial exige proprietária e revisão prévia", async () => {
  courseData();
  const path = "course/editor?id=6-1";
  expect((await call(path, undefined, true)).status).not.toBe(200);
  expect(await (await call("course/index")).json()).toEqual([]);
  login("owner", true);
  const initial = (await (await call(path, undefined, true)).json()) as {
    snapshot: unknown;
  };
  const post = (stage: string, revision: number) =>
    call(
      path,
      {
        stage,
        revision,
        reason: "revisão de teste",
        confirm: true,
        snapshot: initial.snapshot,
      },
      true,
    );
  expect((await post("PUBLISHED", 1)).status).toBe(409);
  expect((await post("REVIEWED", 1)).status).toBe(200);
  expect((await post("PUBLISHED", 2)).status).toBe(200);
  expect(await (await call("course/index")).json()).toHaveLength(1);
  expect(db.prepare("SELECT count(*) n FROM course_history").get()?.n).toBe(2);
});
test("a conta controla suas anotações e respostas", async () => {
  courseData();
  env.COURSE_PREVIEW = "local";
  const data = {
    note: "teste pessoal",
    favorite: true,
    goal: 4,
    last: 5,
    completed: false,
  };
  expect(
    (await call("course/records", { lesson: "6-1", data }, true)).status,
  ).toBe(200);
  const res = await worker.fetch(
    new Request("http://localhost/api/course/task", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "Content-Type": "application/json",
        authorization: "Bearer test",
      },
      body: JSON.stringify({ lesson: "6-1", slot: 1, seed: 3, answer: "3" }),
    }),
    env,
  );
  expect(await res.json()).toMatchObject({ correct: true });
  expect(
    await (await call("course/records", undefined, true)).json(),
  ).toMatchObject({
    notes: { "6-1": data },
    attempts: [{ answer: "3" }],
  });
  login("b");
  expect(
    await (await call("course/records?uid=a", undefined, true)).json(),
  ).toEqual({
    notes: {},
    attempts: [],
  });
});
test("exercício gerado tem registro próprio vinculado à conta", async () => {
  courseData();
  env.COURSE_PREVIEW = "local";
  db.exec("INSERT INTO course_items VALUES('6-1-g','6-1','generator','{}')");
  const response = await worker.fetch(
    new Request("http://localhost/api/course/task", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "Content-Type": "application/json",
        authorization: "Bearer test",
      },
      body: JSON.stringify({ lesson: "6-1", slot: 0, seed: 0, answer: "202" }),
    }),
    env,
  );
  expect(response.status).toBe(200);
  expect(
    db.prepare("SELECT item,correct FROM course_answers WHERE uid='a'").get(),
  ).toMatchObject({ item: "6-1-g", correct: 1 });
});

test("acervo mantém gabaritos no servidor e tentativas isoladas por UID", async () => {
  const endpoint = "course/editorial?id=6-1t1";
  const item = {
    id: "example-test",
    prompt: "Qual é a metade?",
    type: "numérico",
    difficulty: "básico",
    answer: "1/2",
    solution: "Exemplo de resolução",
  };
  db.exec(
    "INSERT INTO course_units VALUES('6u1',6,'Números',1); INSERT INTO course_lessons VALUES('6-1','6u1','[]','{}',1,'PUBLISHED')",
  );
  db.prepare("INSERT INTO editorial_topics VALUES(?,?,?,?,?)").run(
    "6-1t1",
    "6-1",
    1,
    JSON.stringify({
      exercises: [item],
      assessment: [{ ...item, id: "exam" }],
    }),
    "fixture",
  );
  expect((await call(endpoint)).status).toBe(401);
  env.COURSE_PREVIEW = "local";
  const published = await (await call(endpoint)).json();
  expect(published).toMatchObject({
    assessment: [{ id: "exam", prompt: item.prompt }],
  });
  expect(JSON.stringify(published)).not.toContain(item.solution);
  expect(JSON.stringify(published)).not.toContain(item.answer);
  expect(
    (
      await call("course/editorial-answer?id=6-1t1", {
        item: "missing",
        answer: "1/2",
      })
    ).status,
  ).toBe(404);
  const submit = (answer: string, auth: boolean) =>
    call("course/editorial-answer?id=6-1t1", { item: item.id, answer }, auth);
  expect(await (await submit("0,51", false)).json()).toMatchObject({
    outcome: "incorrect",
  });
  expect(await (await submit("0,50", true)).json()).toMatchObject({
    outcome: "correct",
  });
  expect(await (await call(endpoint, undefined, true)).json()).toMatchObject({
    progress: { [item.id]: "correct" },
  });
  login("b");
  expect(await (await call(endpoint, undefined, true)).json()).toMatchObject({
    progress: {},
  });
  expect(await (await call(endpoint)).json()).toMatchObject({ progress: {} });
});
test("catálogo sem corpo e direitos por produto em todas as rotas", async () => {
  courseData();
  db.exec("UPDATE course_lessons SET stage='PUBLISHED'");
  const index = await call("catalog?year=6");
  expect(await index.json()).toMatchObject({ items: [{ id: "6-1" }] });
  const list = await (await call("course/index")).text();
  expect(list).not.toContain("theory");
  for (const path of [
    "course/task",
    "course/lesson?id=6-1",
    "topics/6-1t1",
    "course/asset?id=6-1t1",
    "attempts?id=6-1t1",
    "course/exam?id=6-1t1",
  ]) {
    expect((await call(path)).status).toBe(401);
    expect((await call(path, undefined, true)).status).toBe(403);
  }
  const lesson = () => call("course/lesson?id=6-1", undefined, true);
  db.exec(
    "INSERT INTO entitlements VALUES('abc','a','fisica','subscription','ACTIVE',1900000000,NULL)",
  );
  expect((await lesson()).status).toBe(403);
  db.exec("UPDATE entitlements SET product='matematica'");
  expect((await lesson()).status).toBe(200);
  db.exec("UPDATE entitlements SET state='PAST_DUE'");
  expect((await lesson()).status).toBe(403);
  expect((await call("trial", {})).status).toBe(200);
  expect((await lesson()).status).toBe(200);
  vi.advanceTimersByTime(604800000);
  expect((await lesson()).status).toBe(403);
  expect((await call("course/records", undefined, true)).status).toBe(200);
  login("owner");
  expect((await lesson()).status).toBe(403);
  login("owner", true);
  expect((await lesson()).status).toBe(200);
});
test("limite público por janela e proteção de cache", async () => {
  for (let n = 0; n < 120; n++)
    expect((await call("course/index")).status).toBe(200);
  const result = await call("course/index");
  expect(result.status).toBe(429);
  expect(result.headers.get("cache-control")).toContain("no-store");
  vi.advanceTimersByTime(60000);
  expect((await call("course/index")).status).toBe(200);
});

function sandbox() {
  Object.assign(env, {
    ENVIRONMENT: "sandbox",
    APP_BASE_URL: "http://localhost",
    ASAAS_ENV: "sandbox",
    BILLING_ENABLED: "sandbox",
    ASAAS_API_KEY: "fixture-key",
    ASAAS_WEBHOOK_TOKEN: "fixture-hook",
  });
  db.exec(
    "INSERT INTO billing_customers VALUES('a','cus_fixture');INSERT INTO institutions VALUES('i','Teste');INSERT INTO referral_codes VALUES('code','i',1);INSERT INTO referrals(uid,code) VALUES('a','code')",
  );
}
const notify = (event: string, token = "fixture-hook") =>
  worker.fetch(
    new Request("https://example.org/api/webhooks/asaas", {
      method: "POST",
      headers: { "asaas-access-token": token },
      body: JSON.stringify({
        id: event,
        event: "PAYMENT_RECEIVED",
        payment: { id: "pay_fixture" },
      }),
    }),
    env,
  );
test("sandbox exige token próprio e confere a cobrança canônica, estorno e atribuição", async () => {
  expect((await notify("e0")).status).toBe(404);
  sandbox();
  expect((await notify("e0", "")).status).toBe(401);
  expect((await notify("e0", "fixture-key")).status).toBe(401);
  let status = "PENDING";
  const mock = vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith("/subscriptions")) {
      const data = JSON.parse(String(init.body));
      expect(data.value).toBe(19.0);
      return Response.json({ ...data, id: "sub_fixture" });
    }
    if (init.method === "DELETE") return Response.json({ deleted: true });
    if (url.endsWith("/payments"))
      return Response.json({
        data: [
          {
            customer: "cus_fixture",
            subscription: "sub_fixture",
            invoiceUrl: "https://sandbox.asaas.com/i/test",
            status: "PENDING",
            value: 19,
          },
        ],
      });
    return Response.json({
      id: "pay_fixture",
      customer: "cus_fixture",
      subscription: "sub_fixture",
      status,
      dueDate: new Date(start * 1000).toISOString().slice(0, 10),
      value: 19.0,
    });
  });
  vi.stubGlobal("fetch", mock);
  await Promise.all([
    call("billing/checkout", { accept: true }),
    call("billing/checkout", { accept: true }),
  ]);
  expect(
    mock.mock.calls.filter(([url]) => url.endsWith("/subscriptions")),
  ).toHaveLength(1);
  const check = async (event: string, expected: number) => {
    expect((await notify(event)).status).toBe(200);
    await reconcile(env);
    expect((await call(paid)).status).toBe(expected);
  };
  await check("e1", 403);
  status = "CONFIRMED";
  await check("e2", 200);
  status = "OVERDUE";
  await check("late-overdue", 200);
  status = "RECEIVED";
  await check("e3", 200);
  await check("e3", 200);
  expect(db.prepare("SELECT count(*) n FROM entitlement_ledger").get()?.n).toBe(
    1,
  );
  expect(db.prepare("SELECT * FROM commissions").all()).toEqual([]);
  expect((await call("billing/cancel", {})).status).toBe(200);
  expect((await call(paid)).status).toBe(200);
  login("b");
  expect((await call(paid)).status).toBe(403);
  login();
  status = "REFUNDED";
  await check("e4", 403);
  status = "RECEIVED";
  await check("late", 403);
  expect(db.prepare("SELECT * FROM commissions").all()).toEqual([]);
  expect(db.prepare("SELECT count(*) n FROM webhook_inbox").get()?.n).toBe(6);
});
test("falha da API e cobrança desconhecida ficam pendentes sem liberar", async () => {
  sandbox();
  await notify("retry");
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(Error())
      .mockResolvedValue(
        Response.json({
          id: "pay_fixture",
          customer: "unknown",
          subscription: "other",
          value: 12,
          status: "RECEIVED",
          dueDate: "2026-06-01",
        }),
      ),
  );
  await reconcile(env);
  db.exec("UPDATE webhook_inbox SET available=0");
  await reconcile(env);
  expect(
    db.prepare("SELECT attempts,status FROM webhook_inbox").get(),
  ).toMatchObject({ attempts: 2, status: "PENDING" });
  expect((await call(paid)).status).toBe(403);
  expect(monthlyPeriod("2024-01-31")[1]).toBe(Date.UTC(2024, 1, 29) / 1000);
});
test("programa institucional fechado inclusive para gestores", async () => {
  db.exec(
    "INSERT INTO institutions VALUES('s','S'); INSERT INTO referral_codes VALUES('ABC','s',1); INSERT INTO institution_managers VALUES('b','s'); UPDATE users SET role='INSTITUTION_MANAGER' WHERE uid='b'",
  );
  expect((await call("referral", { code: "ABC" })).status).toBe(404);
  login("b");
  expect((await call("institution")).status).toBe(404);
  expect(db.prepare("SELECT * FROM referrals").all()).toEqual([]);
});
test("revisão exige titular, MFA, sessão recente e bloqueia promoção sem validação", async () => {
  db.exec(
    "INSERT INTO course_units VALUES('6u1',6,'Números',1); INSERT INTO course_lessons VALUES('6-1','6u1','[]','{}',1,'PUBLISHED'); INSERT INTO curriculum_topics VALUES('6-1t1','6-1','História',1);INSERT INTO topic_revisions(topic,revision,body,stage) VALUES('6-1t1',2,'{}','DRAFT')",
  );
  const path = "operations/topic?id=6-1t1",
    args = {
      revision: 2,
      decision: "IN_REVIEW",
      reason: "Iniciar revisão",
      human: true,
    };
  expect((await call(path, args)).status).toBe(403);
  login("owner");
  expect((await call(path)).status).toBe(403);
  login("owner", true);
  expect((await call(path, args)).status).toBe(200);
  expect((await call(path, args)).status).toBe(409);
  expect((await call(path, { ...args, decision: "APPROVED" })).status).toBe(
    409,
  );
  expect(db.prepare("SELECT action FROM audit").get()?.action).toBe(
    "topic_IN_REVIEW",
  );
  vi.setSystemTime((start + 300) * 1000);
  expect((await call(path)).status).toBe(401);
});
test("revisão espaçada, habilidade e tentativas continuam privadas após expirar", async () => {
  db.exec(
    "INSERT INTO course_units VALUES('6u1',6,'Números',1); INSERT INTO course_lessons VALUES('6-1','6u1','[]','{}',1,'PUBLISHED'); INSERT INTO curriculum_topics VALUES('6-1t1','6-1','História',1);INSERT INTO topic_aliases VALUES('/curso/6-1?topico=1','6-1t1');INSERT INTO editorial_topics VALUES('6-1t1','6-1',1,'{}','fixture')",
  );
  db.prepare(
    "INSERT INTO topic_revisions(topic,revision,body,stage) VALUES('6-1t1',2,?,'PUBLISHED')",
  ).run(
    JSON.stringify({
      exercises: [
        {
          id: "q",
          skill: "contar",
          type: "numérico",
          answer: "2",
          solution: "privada",
        },
      ],
      assessment: [],
    }),
  );
  await call("trial", {});
  expect(
    (
      await call(
        "course/editorial-answer?id=6-1t1",
        { item: "q", answer: "3" },
        true,
      )
    ).status,
  ).toBe(200);
  vi.setSystemTime((start + 604800) * 1000);
  expect((await call("topics/6-1t1", undefined, true)).status).toBe(403);
  const record = await (await call("me/progress")).json();
  expect(record).toMatchObject({
    items: [{ topic: "6-1t1", attempts: 1 }],
    skills: [{ skill: "contar", errors: 1 }],
  });
  expect(JSON.stringify(record)).not.toContain("privada");
  login("b");
  expect(await (await call("me/progress?uid=a")).json()).toMatchObject({
    items: [],
    skills: [],
  });
});
test("teste, cliente, fatura, confirmação, renovação e cancelamento com API simulada", async () => {
  sandbox();
  db.exec("DELETE FROM billing_customers");
  expect((await call("trial", {})).status).toBe(200);
  vi.setSystemTime((start + 604800) * 1000);
  vi.mocked(identify).mockResolvedValue({
    uid: "a",
    auth: start + 604799,
    mfa: false,
  });
  expect((await call(paid)).status).toBe(403);
  const form = {
    payer: { name: "Teste sintético", cpfCnpj: "0".repeat(11) },
    accept: true,
    method: "PIX",
  };
  let payment = "pay_fixture",
    dueDate = new Date(Date.now()).toISOString().slice(0, 10),
    status = "PENDING";
  const api = vi.fn(async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body || "{}"));
    if (url.endsWith("/customers"))
      return Response.json({
        id: "cus_fixture",
        externalReference: body.externalReference,
      });
    if (url.endsWith("/subscriptions"))
      return Response.json({ ...body, id: "sub_fixture" });
    if (init.method === "DELETE") return Response.json({ deleted: true });
    const row = {
      id: payment,
      subscription: "sub_fixture",
      customer: "cus_fixture",
      dueDate,
      status,
      value: 19,
      netValue: 18,
      billingType: "PIX",
      invoiceUrl: "https://sandbox.asaas.com/i/example",
    };
    return Response.json(
      url.includes("/subscriptions/") ? { data: [row] } : row,
    );
  });
  vi.stubGlobal("fetch", api);
  expect((await call("billing/checkout", { ...form, price: 1 })).status).toBe(
    400,
  );
  expect(
    (await call("billing/checkout", { ...form, card: "forbidden" })).status,
  ).toBe(400);
  expect(api).not.toHaveBeenCalled();
  expect(await (await call("billing/checkout", form)).json()).toMatchObject({
    invoice: "https://sandbox.asaas.com/i/example",
    status: "PENDING",
  });
  expect((await call(paid)).status).toBe(403);
  expect(api.mock.calls.filter(([u]) => u.endsWith("/customers"))).toHaveLength(
    1,
  );
  expect(
    JSON.stringify(db.prepare("SELECT * FROM customer_requests").get()),
  ).not.toContain(form.payer.cpfCnpj);
  status = "CONFIRMED";
  await notify("confirmed");
  await reconcile(env);
  expect((await call(paid)).status).toBe(200);
  const until = monthlyPeriod(dueDate)[1];
  payment = "pay_renewal";
  dueDate = new Date(until * 1000).toISOString().slice(0, 10);
  status = "RECEIVED";
  await sweep(env);
  expect(db.prepare("SELECT count(*) n FROM entitlement_ledger").get()?.n).toBe(
    2,
  );
  expect((await call("billing/cancel", {})).status).toBe(200);
  expect((await call("billing/checkout", form)).status).toBe(409);
  vi.setSystemTime(until * 1000);
  expect((await call(paid)).status).toBe(200);
  expect(await (await call("billing/status")).json()).toMatchObject({
    access: "ACTIVE",
    status: "CANCELED",
    paidUntil: monthlyPeriod(dueDate)[1],
  });
  login("b");
  expect(await (await call("billing/status")).json()).toMatchObject({
    history: [],
    status: "NONE",
  });
  login("owner", true);
  expect(await (await call("admin/visao-geral")).json()).toMatchObject({
    lancamento: { acessos_pagos_vigentes: 1, mrr_centavos: 0 },
  });
  vi.setSystemTime(monthlyPeriod(dueDate)[1] * 1000);
  login("a");
  expect((await call(paid)).status).toBe(403);
});
test("configuração misturada não habilita o gateway nem a prévia", async () => {
  sandbox();
  env.ASAAS_ENV = "production";
  env.ENVIRONMENT = "production";
  env.COURSE_PREVIEW = "local";
  expect((await notify("blocked")).status).toBe(404);
  expect((await call("course/lesson?id=6-1")).status).toBe(401);
  expect((await call("billing/checkout", { accept: true })).status).toBe(404);
});
test("sitemap só anuncia páginas públicas no domínio configurado", async () => {
  env.APP_BASE_URL = "https://site.example";
  expect(
    (await worker.fetch(new Request("https://outro.example/sitemap.xml"), env))
      .status,
  ).toBe(404);
  const res = await worker.fetch(
    new Request("https://site.example/sitemap.xml"),
    env,
  );
  expect(res.headers.get("content-type")).toContain("application/xml");
  const xml = await res.text();
  expect(xml).toContain("https://site.example/planos");
  expect(xml).not.toMatch(/administracao|conta\b|curso|api\//);
});
test("reativação preserva contrato anterior e isola estorno tardio", async () => {
  sandbox();
  db.exec(
    "INSERT INTO billing_subscriptions(uid,product,reference,provider,status,amount) VALUES('a','matematica','old','sub_old','CANCELED',1900); INSERT INTO contract_history VALUES('old','matematica',unixepoch());",
  );
  const mock = vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith("/subscriptions"))
      return Response.json({ ...JSON.parse(String(init.body)), id: "sub_new" });
    if (url.endsWith("/payments")) return Response.json({ data: [] });
    return Response.json({
      id: "pay_fixture",
      customer: "cus_fixture",
      subscription: "sub_old",
      status: "REFUNDED",
      value: 19,
      refunds: null,
      dueDate: "2026-01-31",
    });
  });
  vi.stubGlobal("fetch", mock);
  expect(
    await (await call("billing/checkout", { accept: true })).json(),
  ).toMatchObject({ status: "PENDING" });
  expect((await call("delete", {})).status).toBe(409);
  await notify("old_refund");
  await reconcile(env);
  expect(await (await call("billing/status")).json()).toMatchObject({
    status: "PENDING",
    history: [{ status: "REFUNDED" }],
  });
  expect(
    db.prepare("SELECT provider FROM contracts WHERE status='PENDING'").get(),
  ).toMatchObject({ provider: "sub_new" });
  expect((await call(paid)).status).toBe(403);
});
test("configuração incompleta, chave de produção e token compartilhado fecham o Sandbox", async () => {
  sandbox();
  const key = env.ASAAS_API_KEY;
  env.ASAAS_API_KEY = "$aact_prod_fixture";
  expect((await notify("e1")).status).toBe(404);
  env.ASAAS_API_KEY = key;
  env.ASAAS_WEBHOOK_TOKEN = key;
  expect((await notify("e2")).status).toBe(404);
  env.ASAAS_WEBHOOK_TOKEN = "fixture-hook";
  delete env.APP_BASE_URL;
  expect((await notify("e3")).status).toBe(404);
});

test("a declaração posterior de maioridade não libera o teste de uma conta sem autorização", async () => {
  db.exec("UPDATE users SET consent=0 WHERE uid='a'");
  const response = await call(
    "profile",
    {
      name: "Pessoa de teste",
      year: "6",
      adult: true,
      goal: "",
      preferences: "",
    },
    true,
  );
  expect(response.status).toBe(200);
  expect(
    db.prepare("SELECT consent FROM users WHERE uid='a'").get(),
  ).toMatchObject({ consent: 0 });
  expect((await call("trial", {}, true)).status).toBe(403);
  expect(
    db.prepare("SELECT count(*) as count FROM trials").get(),
  ).toMatchObject({ count: 0 });
});

test("exclusão em falha do Firebase mantém o bloqueio durante a retentativa", async () => {
  env.FIREBASE_API_KEY = "fixture-key";
  const remove = vi
    .fn()
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(Response.json({}));
  vi.stubGlobal("fetch", remove);
  expect((await call("delete", {}, true)).status).toBe(503);
  expect((await call("me", undefined, true)).status).toBe(403);
  expect(db.prepare("SELECT uid FROM pending_deletions").all()).toEqual([
    { uid: "a" },
  ]);
  expect((await call("delete", {}, true)).status).toBe(200);
  expect(db.prepare("SELECT uid FROM pending_deletions").all()).toEqual([]);
  expect(db.prepare("SELECT uid FROM users").all()).toEqual([{ uid: "b" }]);
  expect(remove).toHaveBeenCalledTimes(2);
});
