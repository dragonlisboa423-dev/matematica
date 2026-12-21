import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { thirdYear } from "./third.mjs";
const origin = "http://127.0.0.1:8787",
  parallel = 20,
  total = 200;
const rows = thirdYear(),
  times = [],
  failures = [];
assert.equal(rows.length, 59, "Carregue primeiro o acervo reservado do 3º EM");
async function request(path, body) {
  const start = performance.now();
  const res = await fetch(origin + path, {
    method: body ? "POST" : "GET",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  times.push(performance.now() - start);
  return json;
}
async function visit(i) {
  const {
    id,
    exercises: [q],
  } = rows[i % rows.length];
  try {
    assert.equal((await request("/api/course/index")).length, 73);
    const topic = await request("/api/topics/" + id);
    assert.equal(topic.id, id);
    assert.equal(topic.exercises[0].prompt, q.prompt);
    assert(
      !("answer" in topic.exercises[0]) && !("solution" in topic.exercises[0]),
    );
    const correct = i < rows.length || i % 2 === 0;
    const result = await request("/api/attempts?id=" + id, {
      item: q.id,
      answer: correct ? q.answer : "123456",
    });
    assert.equal(result.outcome === "correct", correct);
    assert(result.solution?.length);
  } catch (error) {
    failures.push({ i, id, message: error.message.slice(0, 60) });
  }
}
const start = performance.now();
for (let i = 0; i < total; i += parallel)
  await Promise.all(Array.from({ length: parallel }, (_, j) => visit(i + j)));
times.sort((a, b) => a - b);
const percentile = (p) => Math.round(times[Math.ceil(times.length * p) - 1]);
const report = {
  environment: "local preview",
  total,
  parallel,
  requests: times.length,
  elapsedMs: Math.round(performance.now() - start),
  p50ms: percentile(0.5),
  p95ms: percentile(0.95),
  p99ms: percentile(0.99),
  failures,
};
mkdirSync(".local/qa", { recursive: true });
writeFileSync(".local/qa/launch-load.json", JSON.stringify(report, null, 2));
console.log({ ...report, failures: failures.length });
assert.equal(failures.length, 0);
