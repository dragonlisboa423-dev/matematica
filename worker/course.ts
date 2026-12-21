import { editorial } from "./editorial";
import { z } from "zod";
import { drill, numeric } from "./drills";
import type { Env } from "./identity";
const moduleId = z.string().regex(/^[1-36789]-\d{1,2}$/);
const task = z.object({
  format: z.enum(["choice", "boolean", "number"]).default("number"),
  lesson: moduleId,
  slot: z.int().min(0).max(40),
  seed: z.int().min(0).max(342),
  answer: z.string().max(50).optional(),
});
const record = z.object({
  note: z.string().max(1500),
  favorite: z.boolean(),
  completed: z.boolean(),
  goal: z.int().min(1).max(80),
  last: z.number().nonnegative(),
});
export async function course(
  env: Env,
  route: string,
  body: unknown,
  uid?: string,
  admin = false,
  query = new URLSearchParams(),
  entitled = false,
) {
  if (
    ["editorial", "editorial-answer", "exercises", "exam", "asset"].includes(
      route,
    )
  )
    return editorial(env, route, body, uid, query);
  const q = (s: string, ...args: (string | number)[]) =>
    env.DB.prepare(s).bind(...args);
  const send = (d: unknown, status = 200) =>
    Response.json(d, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const permitted =
    env.COURSE_PREVIEW === "local" ? "stage!='ARCHIVED'" : "stage='PUBLISHED'";
  if (route === "editor" && admin && uid) {
    const id = moduleId.parse(query.get("id"));
    const old = await q("SELECT * FROM course_lessons WHERE id=?", id).first<{
      body: string;
      revision: number;
      stage: string;
    }>();
    if (!old) return send({}, 404);
    const items = (
      await q(
        "SELECT body FROM course_items WHERE lesson=? AND kind='numeric' ORDER BY length(id),id",
        id,
      ).all<{ body: string }>()
    ).results.map((v) => JSON.parse(v.body));
    const snapshot = {
      lesson: JSON.parse(old.body),
      items: items.map(({ id, lesson, prompt, answer, solution }) => ({
        id,
        lesson,
        prompt,
        answer,
        solution,
      })),
    };
    if (!body)
      return send({
        snapshot,
        revision: old.revision,
        stage: old.stage,
        history: (
          await q(
            "SELECT revision,stage,content FROM course_history WHERE lesson=? ORDER BY revision DESC LIMIT 20",
            id,
          ).all()
        ).results,
      });
    const text = z.string().trim().min(1).max(3000);
    const change = z
      .object({
        revision: z.int(),
        reason: text.min(5).max(250),
        confirm: z.literal(true),
        stage: z.enum([
          "DRAFT",
          "IN_PROGRESS",
          "AWAITING_REVIEW",
          "REVIEWED",
          "PUBLISHED",
          "ARCHIVED",
        ]),
        snapshot: z.object({
          lesson: z.object({
            id: moduleId,
            title: text,
            objective: text.optional(),
            summary: text.optional(),
            theory: text,
            example: text,
            mistake: text,
            formula: text.max(300),
            sections: z
              .array(z.tuple([text, text]))
              .max(15)
              .optional(),
            position: z.int().min(1).max(500).optional(),
          }),
          items: z.array(
            z.object({
              id: text,
              lesson: moduleId,
              answer: z.number(),
              prompt: text,
              solution: text,
            }),
          ),
        }),
      })
      .parse(body);
    const { lesson, items: edited } = change.snapshot;
    if (
      change.revision !== old.revision ||
      lesson.id !== id ||
      edited.length !== items.length ||
      edited.some((it, i) => it.id !== items[i].id || it.lesson !== id)
    )
      return send({}, 409);
    const next = { ...snapshot.lesson, ...lesson };
    if (
      change.stage === "PUBLISHED" &&
      (old.stage !== "REVIEWED" ||
        JSON.stringify(next) !== old.body ||
        edited.some(
          (it, i) =>
            it.prompt !== items[i].prompt ||
            it.solution !== items[i].solution ||
            it.answer !== items[i].answer,
        ))
    )
      return send({}, 409);
    await env.DB.batch([
      q(
        "INSERT INTO course_history(lesson,revision,content,stage) VALUES(?,?,?,?)",
        id,
        old.revision,
        JSON.stringify(snapshot),
        old.stage,
      ),
      q(
        "UPDATE course_lessons SET revision=revision+1,stage=?,body=? WHERE id=?",
        change.stage,
        JSON.stringify(next),
        id,
      ),
      ...edited.map((it) =>
        q(
          "UPDATE course_items SET body=json_patch(body,?) WHERE id=?",
          JSON.stringify({
            id: it.id,
            lesson: it.lesson,
            prompt: it.prompt,
            answer: it.answer,
            solution: it.solution,
          }),
          it.id,
        ),
      ),
      q(
        "INSERT INTO audit(actor,action,target,reason) VALUES(?,?,?,?)",
        uid,
        "course:" + change.stage,
        id,
        change.reason,
      ),
    ]);
    return send(true);
  }
  if (route === "stats" && admin) {
    return send({
      erros: (
        await q(
          "SELECT item,count(*) respostas,round(100.0*avg(1-correct),1) percentual FROM course_answers GROUP BY item ORDER BY percentual DESC LIMIT 50",
        ).all()
      ).results,
      relatos: (
        await q(
          "SELECT lesson,reason,created FROM course_reports ORDER BY created DESC LIMIT 50",
        ).all()
      ).results,
      lacunas: (
        await q(
          "SELECT unit,count(*) modulos FROM course_lessons WHERE stage!='PUBLISHED' GROUP BY unit",
        ).all()
      ).results,
    });
  }
  if (route === "lesson") {
    const id = moduleId.parse(query.get("id"));
    const row = await q(
      `SELECT body FROM course_lessons WHERE id=? AND ${permitted}`,
      id,
    ).first<string>("body");
    return row ? send(JSON.parse(row)) : send({}, 404);
  }
  if (route === "index" || route === "catalog") {
    const year = query.get("year");
    const unit = query.get("unit");
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .max(100000)
      .parse(query.get("cursor") ?? 0);
    const paged = route === "catalog";
    const rows = await q(
      `SELECT l.id,l.stage,u.year,u.title unit,
      json_extract(l.body,'$.title') title,json_extract(l.body,'$.level') level,
      json_extract(l.body,'$.topics') topics,
      (SELECT count(*) FROM course_items WHERE lesson=l.id AND kind='numeric') quantity,
      (SELECT count(*) FROM editorial_topics t WHERE lesson=l.id AND
      (?=1 OR EXISTS(SELECT 1 FROM topic_revisions v WHERE v.topic=t.id AND v.stage='PUBLISHED'))) editorial_count
      FROM course_lessons l JOIN course_units u ON u.id=l.unit WHERE ${permitted}
      AND (?='' OR u.year=?) AND (?='' OR u.title=?)
      ORDER BY u.position,coalesce(json_extract(l.body,'$.position'),cast(substr(l.id,3) AS integer)),l.id LIMIT ? OFFSET ?`,
      Number(env.COURSE_PREVIEW === "local"),
      year || "",
      year || "",
      unit || "",
      unit || "",
      paged ? 21 : -1,
      offset,
    ).all<{ topics: string; editorial_count: number }>();
    const entries = rows.results.map(
      ({ topics, editorial_count, ...metadata }) => ({
        ...metadata,
        topics: JSON.parse(topics || "[]"),
        editorial: editorial_count > 0,
      }),
    );
    return send(
      paged
        ? {
            items: entries.slice(0, 20),
            next: entries.length > 20 ? offset + 20 : null,
          }
        : entries,
    );
  }
  if (route === "records" && uid) {
    if (body) {
      const input = z.object({ lesson: moduleId, data: record }).parse(body);
      await q(
        "INSERT INTO course_progress VALUES(?,?,?,unixepoch()) ON CONFLICT(uid,lesson) DO UPDATE SET record=excluded.record,updated=excluded.updated",
        uid,
        input.lesson,
        JSON.stringify(input.data),
      ).run();
      return send(true);
    }
    const notes = await q(
      "SELECT lesson,record FROM course_progress WHERE uid=?",
      uid,
    ).all<{ lesson: string; record: string }>();
    const attempts = await q(
      "SELECT response FROM course_answers WHERE uid=? ORDER BY created DESC,rowid DESC LIMIT 500",
      uid,
    ).all<{ response: string }>();
    return send({
      notes: Object.fromEntries(
        notes.results.map((v) => [v.lesson, JSON.parse(v.record)]),
      ),
      attempts: attempts.results.map((v) => {
        const attempt = JSON.parse(v.response);
        if (entitled) return attempt;
        const { lesson, slot, seed, correct, at, format } = attempt;
        return { lesson, slot, seed, correct, at, format };
      }),
    });
  }
  if (route === "report" && uid && body) {
    const input = z
      .object({ lesson: moduleId, reason: z.string().trim().min(5).max(500) })
      .parse(body);
    await q(
      "INSERT OR REPLACE INTO course_reports(uid,lesson,reason) VALUES(?,?,?)",
      uid,
      input.lesson,
      input.reason,
    ).run();
    return send(true);
  }
  if (route !== "task" || !body) return send({}, 404);
  const { lesson, slot, seed, answer, format } = task.parse(body);
  const id = lesson + "-" + (slot || "g");
  const row = await q(
    `SELECT i.body FROM course_items i JOIN course_lessons l ON i.lesson=l.id WHERE i.id=? AND ${permitted}`,
    id,
  ).first<string>("body");
  if (!row) return send({}, 404);
  const item = slot ? JSON.parse(row) : drill(lesson, seed);
  const pick = (seed * 17 + slot * 11) % 4;
  const offset = Math.max(1, Math.round(Math.abs(item.answer) * 0.1));
  const shown = Number((item.answer + (pick % 2) * offset).toFixed(8));
  const options =
    format === "choice"
      ? Array.from({ length: 4 }, (_, i) =>
          Number((item.answer + (i - pick) * offset).toFixed(8)),
        )
      : undefined;
  const prompt =
    format === "boolean"
      ? item.prompt +
        " A resposta, com até oito casas decimais, é " +
        shown +
        "?"
      : item.prompt;
  if (answer === undefined)
    return send({ prompt, hint: item.solutionHint, options });
  const value = numeric(answer);
  if (
    format === "boolean"
      ? !["Verdadeiro", "Falso"].includes(answer)
      : !Number.isFinite(value)
  )
    return send({}, 400);
  const expected =
    format === "boolean" ? (pick % 2 ? "Falso" : "Verdadeiro") : item.answer;
  const result = {
    lesson,
    slot,
    seed,
    answer,
    format,
    correct:
      format === "boolean"
        ? answer === expected
        : Math.abs(value - item.answer) < 1e-8,
    expected,
    solution: item.solution + " Valor: " + item.answer + ".",
    prompt,
    at: Date.now(),
  };
  if (uid)
    await q(
      "INSERT INTO course_answers(id,uid,item,correct,response) VALUES(?,?,?,?,?)",
      crypto.randomUUID(),
      uid,
      id,
      Number(result.correct),
      JSON.stringify(result),
    ).run();
  return send(result);
}
