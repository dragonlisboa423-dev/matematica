import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { nodes } from "../src/services/catalog";
test("navegação, progresso, busca e larguras", async ({ page }) => {
  test.setTimeout(100000);
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const path of [
      "/",
      "/matematica",
      "/laboratorio",
      "/aula/1",
      "/estudar",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width + " " + path,
      ).toBeLessThanOrEqual(width);
    }
  }
  await page.goto("/aula/1");
  await page.getByText("Concluir aula").click();
  await page.getByText("Favoritar", { exact: true }).click();
  await page.getByLabel("Resposta", { exact: true }).fill("6");
  await page.getByText("Conferir").click();
  await expect(page.getByText(/Correto!/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Remover favorito")).toBeVisible();
  await page.getByText("Meus estudos", { exact: true }).click();
  await expect(page.getByText(/1 de 3 aulas concluídas/)).toBeVisible();
  await page.goto("/matematica");
  await page.getByLabel("Pesquisar assunto").fill("equacoes");
  await page.getByLabel("Disponíveis").check();
  await page
    .getByRole("link", { name: /Equações do primeiro grau 7º/ })
    .click();
  await expect(page.locator("h1")).toHaveText("Equações do primeiro grau");
  await page.goto("/administracao/usuarios");
  await expect(page.locator("h1")).toHaveText("Acesso restrito");
});
test("todas as URLs curriculares", async ({ request }) => {
  test.setTimeout(100000);
  for (let i = 0; i < nodes.length; i += 10)
    await Promise.all(
      nodes.slice(i, i + 10).map(async (n) => {
        const r = await request.get(n.id, {
          headers: { Accept: "text/html", "Sec-Fetch-Mode": "navigate" },
        });
        expect(r.status()).toBe(200);
        expect(await r.text()).toContain('id="root"');
      }),
    );
});
test("laboratório, avaliação, tema e modo visitante", async ({ page }) => {
  await page.goto("/laboratorio");
  await page.getByLabel("Primeiro número").fill("12");
  await page.getByLabel("Operação").selectOption("÷");
  await expect(page.getByText("= 6", { exact: true })).toBeVisible();
  await page.getByRole("slider").last().press("ArrowRight");
  await page.getByRole("slider").last().press("ArrowRight");
  await expect(page.getByText("Em equilíbrio!")).toBeVisible();
  await page.getByLabel("Alternar tema").click();
  await page.goto("/simulados");
  await expect(page.locator(".site")).toHaveClass(/dark/);
  for (const value of ["16", "3", "8"]) {
    await page.getByLabel("Resposta", { exact: true }).fill(value);
    await page.getByText("Conferir").click();
    await page
      .getByRole("button", {
        name: value === "8" ? "Ver resultado" : "Próxima",
      })
      .click();
  }
  await expect(page.getByText(/3 de 3 acertos/)).toBeVisible();
  await page.goto("/flashcards");
  await page.getByText("Virar cartão").click();
  await expect(page.getByText(/Subtraia 7/)).toBeVisible();
  await page.goto("/conta");
  await expect(page.getByText(/aguardando configuração/)).toBeVisible();
});
test("jornada guiada e exercícios no Worker", async ({
  page,
  request,
  baseURL,
}) => {
  const index = await request.get("/api/course/index");
  expect(index.status()).toBe(200);
  const data = await index.json();
  expect(data.length).toBe(73);
  const problem = await request.post("/api/course/task", {
    headers: { Origin: baseURL! },
    data: { lesson: "6-1", slot: 1, seed: 0 },
  });
  expect(problem.status()).toBe(200);
  expect(await problem.json()).not.toHaveProperty("answer");
  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto("/curso");
  await expect(
    page.getByRole("heading", { name: "Curso de Matemática" }),
  ).toBeVisible();
  await page.getByLabel("Busca no curso").fill("romana");
  await page.goto("/curso/6-1");
  await expect(page.locator(".katex")).toBeVisible();
  await page.locator("textarea").fill("Valor posicional");
  await page.getByText("Concluir leitura").click();
  await page.reload();
  await expect(page.locator("textarea")).toHaveValue("Valor posicional");
  await expect(page.getByText(/Concluído ·/)).toBeVisible();
  await page.getByText("Avaliar o módulo").click();
  for (const answer of ["6000", "128", "35"]) {
    await page.getByLabel("Resposta numérica ou fração").fill(answer);
    await page.getByText("Enviar resposta").click();
    await expect(page.getByText("Correto!")).toBeVisible();
    await page
      .getByRole("button", {
        name: answer === "35" ? "Ver relatório" : "Continuar",
      })
      .click();
  }
  await expect(page.getByText("Resultado · 100%")).toBeVisible();
  await page.getByText("Voltar aos estudos").click();
  await expect(page.getByText(/Dominado ·/)).toBeVisible();
  for (const id of ["7-1", "8-1", "9-1", "1-1", "2-1", "3-1"]) {
    await page.goto("/curso/" + id);
    await expect(page.locator(".katex")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
});
test("laboratório ampliado", async ({ page }) => {
  await page.goto("/laboratorio");
  for (let i = 0; i < 11; i++) {
    await page.getByLabel("Experimento").selectOption(String(i));
    await expect(page.getByLabel("Experimento")).toHaveValue(String(i));
  }
  await page.getByLabel("Entrada").fill("16");
  await expect(page.locator("output").filter({ hasText: /^4$/ })).toBeVisible();
});
test("novas tentativas, alternativas e recuperação", async ({ page }) => {
  await page.goto("/curso/6-1");
  await expect(page.getByText("Banco completo · 40")).toBeVisible();
  await expect(page.getByText("Quanto vale um espaço?")).toBeVisible();
  await page.getByText("Escolha e verdadeiro ou falso").click();
  await expect(page.getByRole("radio")).toHaveCount(4);
  await page.getByRole("radio").first().check();
  await page.getByText("Enviar resposta").click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("radio")).toHaveCount(2);
  await page.getByRole("radio").last().check();
  await page.getByText("Enviar resposta").click();
  await page.getByText("Ver relatório").click();
  await expect(page.getByText(/Resultado ·/)).toBeVisible();
  await page.goto("/curso/7-1");
  await page.getByText("Gerar questão").click();
  await page.getByLabel("Resposta numérica ou fração").fill("10000");
  await page.getByText("Enviar resposta").click();
  await expect(page.getByText("Revise o raciocínio.")).toBeVisible();
  await page.goto("/curso");
  await page.getByText(/Caderno de erros/).click();
  await page.getByText("Refazer", { exact: true }).first().click();
  await expect(page.getByLabel("Resposta numérica ou fração")).toBeVisible();
});
test("leitura dos 73 módulos e páginas por tópico", async ({
  page,
  request,
}) => {
  test.setTimeout(150000);
  const lessons = (await (await request.get("/api/course/index")).json()) as {
    id: string;
    title: string;
    topics: string[];
    objective: string;
    summary: string;
  }[];
  expect(lessons).toHaveLength(73);
  await page.setViewportSize({ width: 360, height: 780 });
  for (const l of lessons) {
    await page.goto("/curso/" + l.id + "?topico=1");
    await expect(page.locator("h1")).toHaveText(l.title);
    await expect(page.locator("h2").first()).toHaveText(l.topics[0]);
    expect(l).not.toHaveProperty("theory");
    const detail = await (
      await request.get("/api/course/lesson?id=" + l.id)
    ).json();
    await expect(page.locator("article")).toContainText(detail.objective);
    await expect(page.locator("article")).toContainText(detail.summary);
    await expect(
      page.getByLabel("Fórmula do módulo").locator(".katex"),
    ).toHaveCount(1);
    if (!l.id.startsWith("3-"))
      await expect(
        page.getByText(/Prática do tópico · 0\/(35|40) enviadas/),
      ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      l.id,
    ).toBeLessThanOrEqual(360);
  }
});

test("acervo dos seis anos serve imagens e corrige após envio", async ({
  page,
  request,
}) => {
  const source = JSON.parse(
    readFileSync("database/editorial/curso_completo.json", "utf8"),
  ) as {
    topics: { id: string; module: string; graphics: { src?: string }[] }[];
  };
  for (const src of new Set(
    source.topics.flatMap((t) =>
      t.graphics.flatMap((g) => (g.src ? [g.src] : [])),
    ),
  )) {
    const image = await request.get(
      "/api/course/asset?id=" +
        source.topics.find((t) => t.graphics.some((g) => g.src === src))!.id +
        "&name=" +
        encodeURIComponent(src.slice(8)),
    );
    expect(image.headers()["content-type"], src).toContain("image/png");
  }
  await page.goto("/curso/6-1?topico=1");
  const assessment = page.locator("details").filter({
    has: page
      .locator("summary")
      .getByText("Avaliação do tópico", { exact: false }),
  });
  await assessment.locator("summary").click();
  await expect(assessment).not.toContainText("Resposta de referência");
  const answers = assessment.locator("textarea");
  const t = await (await request.get("/api/course/editorial?id=6-1t1")).json();
  const count = t.revision === 2 ? 5 : 8;
  expect(t.exercises).toHaveLength(count === 5 ? 35 : 40);
  for (const q of [...t.exercises, ...t.assessment]) {
    expect(q).not.toHaveProperty("answer");
    expect(q).not.toHaveProperty("solution");
  }
  if (count === 5) {
    expect(t.resources).toHaveLength(5);
    for (const r of t.resources)
      expect(
        (await request.get("/api/course/asset?id=6-1t1&name=" + r.name)).ok(),
      ).toBe(true);
    expect(
      (
        await request.get(
          "/api/course/asset?id=6-1t2&name=" + t.resources[0].name,
        )
      ).status(),
    ).toBe(404);
  }
  await expect(answers).toHaveCount(count);
  await answers.first().fill(count === 5 ? "40" : "XI");
  await assessment.getByRole("button", { name: "Entregar avaliação" }).click();
  await expect(assessment).not.toContainText("Resposta de referência");
  for (let i = 1; i < count; i++) await answers.nth(i).fill("tentativa");
  await assessment.getByRole("button", { name: "Entregar avaliação" }).click();
  await expect(assessment).toContainText("Resposta correta.");
  await page.reload();
  await expect(
    page.getByText("Avaliação do tópico · " + count + " questões"),
  ).toBeVisible();
  await page.getByRole("link", { name: "Próximo tópico", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Sistema de numeração decimal",
      exact: true,
    }),
  ).toBeVisible();
});
test("oficina por teclado, imagem protegida e leitura de mídia local", async ({
  page,
  request,
}) => {
  const topic = await (await request.get("/api/topics/6-1t1")).json();
  await page.goto("/curso/6-1?topico=1");
  const slider = page.getByLabel("Quantidade de fichas");
  await slider.press("ArrowRight");
  await expect(page.getByText(/18 fichas · 1 dezena/)).toBeVisible();
  const image = page.locator("figure img").first();
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  if (topic.revision === 2) {
    await page
      .getByText(/^Vídeo ·/)
      .first()
      .click();
    const video = page.locator("video").first();
    await expect
      .poll(() => video.evaluate((el) => (el as HTMLVideoElement).duration))
      .toBe(60);
    await page
      .getByText(/^Leitura ·/)
      .first()
      .click();
    await expect(
      page.locator("#recursos details[open] > p[style]").first(),
    ).toBeVisible();
  }
});

import models from "../src/features/models.json" with { type: "json" };
import { existsSync } from "node:fs";
test("modelos de matemática respondem aos dois controles e reiniciam", async ({
  page,
}) => {
  test.setTimeout(350000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewportSize({ width: 320, height: 800 });
  for (const id of Object.values(models).flat()) {
    if (id.startsWith("3-") && !existsSync(".local/private/terceiro.txt"))
      continue;
    const [mod, n] = id.split("t");
    await page.goto("/curso/" + mod + "?topico=" + n);
    const panel = page.getByRole("region", { name: "Modelo matemático" });
    const svg = panel.getByRole("img");
    await expect(svg, id).toBeVisible();
    const before = await svg.getAttribute("aria-label");
    if (id === "7-10t2") expect(before).toContain("(3 + 4 + 5) / 3");
    for (const input of await panel.getByRole("slider").all()) {
      const prev = await svg.getAttribute("aria-label");
      await input.press("ArrowRight");
      await expect
        .poll(() => svg.getAttribute("aria-label"), { message: id })
        .not.toBe(prev);
    }
    await panel.getByRole("button").click();
    await expect(svg).toHaveAttribute("aria-label", before!);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      id,
    ).toBeLessThanOrEqual(320);
  }
  expect(errors).toEqual([]);
});
test("ano final, resolução guiada, prática e persistência de visitante", async ({
  page,
}) => {
  test.skip(!existsSync(".local/private/terceiro.txt"), "Lote reservado");
  await page.goto("/curso/3-1?topico=3");
  await page.getByText("Conferir raciocínio", { exact: true }).click();
  await expect(page.locator(".reason")).toContainText("√(9+16)=5");
  await page.getByText("Prática do tópico", { exact: false }).click();
  await page
    .getByLabel("Resposta", { exact: true })
    .first()
    .fill(
      readFileSync(".local/private/terceiro.txt", "utf8")
        .split("\n")
        .find((row) => row.startsWith("3-1t3|"))!
        .split("|")[5],
    );
  await page.getByText("Enviar resposta", { exact: true }).click();
  await expect(
    page.getByText("Resposta correta.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Prática do tópico · 1/1 enviadas"),
  ).toBeVisible();
});
test("navegação pública e plano provisório", async ({ page }) => {
  for (const route of [
    "beneficios",
    "contato",
    "ajuda",
    "perguntas",
    "demonstracao",
    "planos",
    "privacidade",
    "termos",
  ]) {
    await page.goto("/" + route);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("main")).not.toContainText(
      "Página não encontrada",
    );
    if (route === "planos")
      await expect(page.locator(".offer")).toContainText("19,00");
  }
});
test("geometria analítica, controle por toque e prova completa", async ({
  browser,
  request,
}) => {
  const file = ".local/private/3-1t1/pratica.txt";
  test.skip(!existsSync(file), "Banco reservado");
  const answers = readFileSync(file, "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(-5)
    .map((q) => q.split("|")[2]);
  const body = await (await request.get("/api/topics/3-1t1")).json();
  expect(body.revision).toBe(2);
  expect(body.exercises).toHaveLength(35);
  expect(body.assessment).toHaveLength(5);
  for (const q of [...body.exercises, ...body.assessment]) {
    expect(q).not.toHaveProperty("answer");
    expect(q).not.toHaveProperty("solution");
  }
  const page = await browser.newPage({
    viewport: { width: 320, height: 760 },
    hasTouch: true,
  });
  await page.goto("/curso/3-1?topico=1");
  const panel = page.getByRole("region", { name: "Modelo matemático" });
  await expect(panel).toContainText("√25");
  await panel
    .getByRole("slider")
    .first()
    .tap({ position: { x: 12, y: 8 } });
  await expect(panel).not.toContainText("√25");
  await panel.getByRole("button").tap();
  await expect(panel).toContainText("√25");
  await page.getByText(/Avaliação do tópico · 5 questões/).tap();
  const exam = page
    .locator("details")
    .filter({ hasText: "Entregar avaliação" })
    .last();
  await exam.getByRole("button").tap();
  await expect(exam).not.toContainText("Resposta de referência");
  for (const [i, answer] of answers.entries())
    await exam.locator("textarea").nth(i).fill(answer);
  await page.getByText("Entregar avaliação", { exact: true }).tap();
  await expect(page.getByText(/Entrega concluída · 5 acertos/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.close();
});
test("recuperação de falha temporária e persistente de leitura", async ({
  page,
}) => {
  let hits = 0;
  await page.route("**/api/course/index", (route) =>
    ++hits <= 2 ? route.fulfill({ status: 503, json: {} }) : route.continue(),
  );
  await page.goto("/curso/6-1?topico=1");
  const retry = page.getByRole("button", { name: "Tentar carregar novamente" });
  await expect(retry).toBeVisible();
  expect(hits).toBe(2);
  await retry.click();
  await expect(page.getByLabel("Quantidade de fichas")).toBeVisible();
  expect(hits).toBe(3);
});

test("plano cartesiano renderiza a revisão e corrige a avaliação", async ({
  page,
  request,
}) => {
  const file = ".local/private/3-1t2/pratica.txt";
  test.skip(!existsSync(file), "Banco reservado do plano cartesiano");
  const topic = await (await request.get("/api/topics/3-1t2")).json();
  expect(topic.revision).toBe(2);
  expect(topic.exercises).toHaveLength(35);
  expect(topic.assessment).toHaveLength(5);
  for (const item of [...topic.exercises, ...topic.assessment]) {
    expect(item).not.toHaveProperty("answer");
    expect(item).not.toHaveProperty("solution");
  }
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/curso/3-1?topico=2");
  await expect(page.locator("#teoria + p")).toContainText(
    "eixos perpendiculares",
  );
  const model = page.getByRole("region", { name: "Modelo matemático" });
  const slider = model.getByRole("slider").first();
  const initial = await slider.inputValue();
  await slider.press("ArrowLeft");
  await expect(slider).not.toHaveValue(initial);
  await model.getByRole("button").click();
  await expect(slider).toHaveValue(initial);
  await page.getByText("Avaliação do tópico · 5 questões").click();
  const exam = page
    .locator("details")
    .filter({ hasText: "Entregar avaliação" })
    .last();
  const answers = readFileSync(file, "utf8").trim().split(/\r?\n/).slice(-5);
  for (const [i, line] of answers.entries()) {
    await exam.locator("textarea").nth(i).fill(line.split("|")[2]);
  }
  await exam.getByRole("button", { name: "Entregar avaliação" }).click();
  await expect(page.getByText(/Entrega concluída · 5 acertos/)).toBeVisible();
});
