import { chromium } from "@playwright/test";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import registry from "../database/course/registry.json" with { type: "json" };
const baseURL = "http://127.0.0.1:8787";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
});
const errors = [],
  passed = [];
const queue = registry.slice();
async function scan() {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 790 },
  });
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) =>
    errors.push([page.url(), e.message.slice(0, 100)]),
  );
  page.on("console", (m) => {
    if (m.type() === "error") errors.push([page.url(), m.text().slice(0, 90)]);
  });
  while (queue.length) {
    const { id, url, title } = queue.shift();
    try {
      const pending = page.waitForResponse(
        (r) => r.url() === baseURL + "/api/course/editorial?id=" + id,
      );
      if (page.url() === "about:blank") await page.goto(url);
      else
        await page.evaluate((path) => {
          history.pushState(null, "", path);
          window.dispatchEvent(new PopStateEvent("popstate"));
        }, url);
      const res = await pending,
        topic = await res.json();
      assert.equal(topic.id, id);
      assert.equal(topic.title, title);
      assert(
        topic.theory.length > 40 &&
          topic.examples.length > 0 &&
          topic.exercises.length > 0,
        "teoria e exercícios",
      );
      assert(
        [...topic.exercises, ...topic.assessment].every(
          (q) => !("answer" in q) && !("solution" in q),
        ),
        "gabarito",
      );
      const section = page.getByRole("region", {
        name: "Estudo de " + title,
        exact: true,
      });
      await section.locator("#teoria + p").waitFor();
      assert.equal(
        await section.locator("#teoria + p").textContent(),
        topic.theory,
      );
      await section.getByText("Prática do tópico", { exact: false }).click();
      const select = section.getByLabel("Questão", { exact: true });
      await select.selectOption({ index: topic.exercises.length - 1 });
      await section
        .getByText(topic.exercises.at(-1).prompt, { exact: true })
        .first()
        .waitFor({ state: "visible" });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "largura",
      );
      passed.push(id);
    } catch (e) {
      errors.push([id, e.message.slice(0, 120)]);
    }
  }
}
try {
  await Promise.all([scan(), scan()]);
} finally {
  await browser.close();
}
mkdirSync(".local/qa", { recursive: true });
writeFileSync(
  ".local/qa/rendered.json",
  JSON.stringify({ passed: passed.sort(), errors }, null, 2),
);
console.log(passed.length, errors.length, errors.slice(0, 5));
assert.equal(errors.length, 0);
assert.equal(passed.length, registry.length);
