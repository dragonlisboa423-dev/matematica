import { test, expect, vi, beforeEach, afterEach } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../worker";
import { identify, type Env } from "../worker/identity";
import { trialSQL, trialArgs, state } from "../worker/access";
vi.mock("../worker/identity", () => ({ identify: vi.fn() }));
let db: DatabaseSync, env: Env;
const start = 1800000000;
const call = (path: string, data?: unknown) =>
  worker.fetch(
    new Request("https://example.org/api/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        origin: "https://example.org",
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
  ])
    db.exec(readFileSync("database/migrations/" + file + ".sql", "utf8"));
  db.exec(
    "INSERT INTO users(uid,profile,consent) VALUES('a','{}',1),('b','{}',1); INSERT INTO materials(id,access,status,body) VALUES('paid','PREMIUM','PUBLISHED','privado'),('open','FREE','PUBLISHED','livre')",
  );
  env = {
    TRILHUME_OWNER_UID: "owner",
    DB: {
      batch: async (ops: { run: () => unknown }[]) => ops.map((op) => op.run()),
      prepare(q: string) {
        const stmt = db.prepare(q);
        return {
          run: async () => stmt.run(),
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
