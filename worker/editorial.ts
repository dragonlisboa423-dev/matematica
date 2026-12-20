import { z } from "zod";
import type { Env } from "./identity";
import { editorialGrade } from "./editorial-math";

export type Outcome = "correct" | "incorrect" | "review";
type EditorialItem = {
  id: string;
  prompt: string;
  type: string;
  difficulty: string;
  answer: string;
  solution: string;
  rubric?: string[];
};
type EditorialTopic = Record<string, unknown> & {
  exercises: EditorialItem[];
  assessment: EditorialItem[];
};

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
  // Editorial status is independent of the existing lesson's publication status.
  if (env.COURSE_PREVIEW !== "local") return send({}, 404);
  const id = z
    .string()
    .regex(/^[126789]-\d{1,2}t\d{1,2}$/)
    .parse(params.get("id"));
  const row = await env.DB.prepare(
    "SELECT t.body FROM editorial_topics t JOIN course_lessons l ON l.id=t.lesson WHERE t.id=? AND l.stage!='ARCHIVED'",
  )
    .bind(id)
    .first<{ body: string }>();
  if (!row) return send({}, 404);

  const { exercises, assessment, ...lesson } = JSON.parse(
    row.body,
  ) as EditorialTopic;
  const prompts = (items: EditorialItem[]) =>
    items.map(({ id, prompt, type, difficulty }) => ({
      id,
      prompt,
      type,
      difficulty,
    }));
  if (route === "editorial" && !payload) {
    const progress = uid
      ? (
          await env.DB.prepare(
            "SELECT item,outcome FROM editorial_attempts WHERE uid=? AND topic=?",
          )
            .bind(uid, id)
            .all<{ item: string; outcome: Outcome }>()
        ).results
      : [];
    return send({
      ...lesson,
      exercises: prompts(exercises),
      assessment: prompts(assessment),
      progress: Object.fromEntries(progress.map((a) => [a.item, a.outcome])),
    });
  }
  if (route !== "editorial-answer" || !payload) return send({}, 405);
  const input = z
    .object({
      item: z.string().max(80),
      answer: z.string().trim().min(1).max(1500),
    })
    .parse(payload);
  const question = [...exercises, ...assessment].find(
    (q) => q.id === input.item,
  );
  if (!question) return send({}, 404);
  const { answer, solution, rubric } = question;
  const outcome = editorialGrade(input.answer, answer, question.type);
  if (uid)
    await env.DB.prepare(
      "INSERT INTO editorial_attempts(uid,topic,item,outcome) VALUES(?,?,?,?) ON CONFLICT(uid,topic,item) DO UPDATE SET outcome=excluded.outcome",
    )
      .bind(uid, id, input.item, outcome)
      .run();
  return send({ outcome, answer, solution, rubric });
}
