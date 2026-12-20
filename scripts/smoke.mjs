import assert from "node:assert/strict";
const base = "http://127.0.0.1:8787";
const times = [];
async function request(path, body) {
  const start = performance.now();
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { Origin: base, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  times.push(performance.now() - start);
  return data;
}
const list = await request("/api/course/index");
assert.equal(list.length, 73);
const tasks = list.flatMap((l) =>
  Array.from({ length: l.quantity + 1 }, (_, slot) => ({
    lesson: l.id,
    slot,
    seed: 5,
  })),
);
for (let i = 0; i < tasks.length; i += 8)
  await Promise.all(
    tasks.slice(i, i + 8).map(async (task) => {
      const item = await request("/api/course/task", task);
      assert(item.prompt && !("answer" in item) && !("solution" in item));
    }),
  );
times.sort((a, b) => a - b);
console.log({
  requests: times.length,
  parallel: 8,
  p50ms: Math.round(times[Math.ceil(times.length * 0.5) - 1]),
  p99ms: Math.round(times[Math.ceil(times.length * 0.99) - 1]),
  p95ms: Math.round(times[Math.ceil(times.length * 0.95) - 1]),
});
