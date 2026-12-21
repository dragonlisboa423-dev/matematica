import { z } from "zod";
import type { Env } from "./identity";
import { editorialGrade } from "./editorial-math";

type Item = {
  id: string;
  prompt: string;
  type: string;
  difficulty: string;
  answer: string;
  solution: string;
  rubric?: string[];
  hints?: string[];
  skill?: string;
};
type Topic = {
  exercises: Item[];
  assessment: Item[];
  graphics: { src?: string }[];
  resources?: { status: string; name: string; kind: string }[];
};
const answerSchema = z.object({
  item: z.string().max(100),
  answer: z.string().trim().min(1).max(1500),
});
const prompt = ({ id, prompt, type, difficulty, hints, skill }: Item) => ({
  id,
  prompt,
  type,
  difficulty,
  hints: hints?.slice(0, 1),
  skill,
});

export async function editorial(
  env: Env,
  route: string,
  payload: unknown,
  uid: string | undefined,
  params: URLSearchParams,
) {
  const send = (value: unknown, status = 200) =>
    Response.json(value, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const id = z
    .string()
    .regex(/^[1-36789]-\d{1,2}t\d{1,2}$/)
    .parse(params.get("id"));
  const preview = env.COURSE_PREVIEW === "local";
  const row = await env.DB.prepare(
    `SELECT coalesce(v.body,t.body) body, coalesce(v.revision,0) revision
 FROM editorial_topics t JOIN course_lessons l ON l.id=t.lesson LEFT JOIN topic_revisions v ON v.topic=t.id
 WHERE t.id=? AND ${preview ? "l.stage!='ARCHIVED' AND (v.stage IS NULL OR v.stage!='ARCHIVED')" : "v.stage='PUBLISHED' AND l.stage='PUBLISHED'"} ORDER BY v.revision DESC LIMIT 1`,
  )
    .bind(id)
    .first<{ body: string; revision: number }>();
  if (!row) return send({}, 404);
  const { exercises, assessment, resources, ...lesson } = JSON.parse(
    row.body,
  ) as Topic;
  const query = (sql: string, ...args: (string | number)[]) =>
    env.DB.prepare(sql).bind(...args);
  if (route === "asset") {
    const path = params.get("name");
    const resource = resources?.find(
      (r) => r.name === path && r.status === "VERIFIED",
    );
    if (
      !path ||
      (!resource && !lesson.graphics.some((g) => g.src === "imagens/" + path))
    )
      return send({}, 404);
    const chunks = await query(
      "SELECT data FROM topic_assets WHERE name=? ORDER BY part",
      resource ? id + "/" + row.revision + "/" + path : path,
    ).all<{ data: string }>();
    if (!chunks.results.length) return send({}, 404);
    const bytes = Uint8Array.from(
      atob(chunks.results.map((r) => r.data).join("")),
      (c) => c.charCodeAt(0),
    );
    return new Response(bytes, {
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Content-Type": resource
          ? resource.kind === "video"
            ? "video/mp4"
            : "text/plain; charset=utf-8"
          : "image/png",
        "Cache-Control": "private, no-store",
      },
    });
  }
  if (route === "exercises") {
    const offset = z.coerce
      .number()
      .int()
      .nonnegative()
      .parse(params.get("cursor") ?? 0);
    const level = params.get("difficulty");
    const filtered = exercises.filter((i) => !level || i.difficulty === level);
    return send({
      items: filtered.slice(offset, offset + 10).map(prompt),
      next: filtered.length > offset + 10 ? offset + 10 : null,
    });
  }
  if (route === "editorial" && !payload) {
    const progress = uid
      ? (
          await query(
            "SELECT item,outcome FROM editorial_attempts WHERE uid=? AND topic=?",
            uid,
            id,
          ).all<{ item: string; outcome: string }>()
        ).results
      : [];
    return send({
      ...lesson,
      revision: row.revision,
      resources: resources?.filter((r) => r.status === "VERIFIED"),
      exercises: exercises.map(prompt),
      assessment: assessment.map(({ id, prompt, type, difficulty }) => ({
        id,
        prompt,
        type,
        difficulty,
      })),
      progress: Object.fromEntries(progress.map((a) => [a.item, a.outcome])),
    });
  }
  if (!payload) return send({}, 405);
  const exam = route === "exam";
  const inputs = exam
    ? z.array(answerSchema).length(assessment.length).parse(payload)
    : [answerSchema.parse(payload)];
  if (
    !inputs.length ||
    new Set(inputs.map((i) => i.item)).size !== inputs.length
  )
    return send({}, 400);
  const writes: D1PreparedStatement[] = [];
  const results = [];
  for (const input of inputs) {
    const question = (exam ? assessment : exercises).find(
      (q) => q.id === input.item,
    );
    if (!question) return send({}, 404);
    const { answer, solution, rubric } = question;
    const outcome = editorialGrade(input.answer, answer, question.type);
    if (uid)
      writes.push(
        query(
          "INSERT INTO editorial_attempts(uid,topic,item,outcome) VALUES(?,?,?,?) ON CONFLICT(uid,topic,item) DO UPDATE SET outcome=excluded.outcome",
          uid,
          id,
          input.item,
          outcome,
        ),
        query(
          "INSERT INTO exercise_attempts(uid,topic,item,revision,outcome) VALUES(?,?,?,?,?)",
          uid,
          id,
          input.item,
          row.revision,
          outcome,
        ),
      );
    if (uid && question.skill)
      writes.push(
        query(
          "INSERT INTO student_skills VALUES(?,?,?,?,?) ON CONFLICT(uid,topic,item) DO UPDATE SET outcome=excluded.outcome,skill=excluded.skill",
          uid,
          id,
          input.item,
          question.skill,
          outcome,
        ),
      );
    results.push({ item: input.item, outcome, answer, solution, rubric });
  }
  if (uid) {
    writes.push(
      query(
        `INSERT INTO user_topic_progress VALUES(?,?,unixepoch(),unixepoch()+?)
    ON CONFLICT(uid,topic) DO UPDATE SET last_seen=excluded.last_seen,review_at=excluded.review_at`,
        uid,
        id,
        results.every((r) => r.outcome === "correct") ? 604800 : 86400,
      ),
    );
    await env.DB.batch(writes);
  }
  return send(exam ? results : results[0]);
}
