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
  await page.locator(".line").click();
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
