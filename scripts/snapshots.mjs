import { chromium } from "@playwright/test";
import { mkdirSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const dir = ".local/qa/screens/";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
});
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:8787" });
  page.setDefaultTimeout(12000);
  const shot = async (name, fullPage = false) => {
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    console.log(name, overflow);
    assert(overflow <= 0);
    await page.screenshot({ path: dir + name + ".png", fullPage });
  };
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await page.locator("h1").waitFor();
    await page.keyboard.press("Tab");
    assert(await page.evaluate(() => document.activeElement !== document.body));
    await shot("inicio-" + width, true);
    await page.goto("/curso/6-1?topico=1");
    const workshop = page.getByLabel("Quantidade de fichas");
    await workshop.waitFor();
    await workshop.press("ArrowRight");
    await workshop.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await shot("oficina-" + width);
  }
  for (const route of ["planos", "estudar", "conta", "administracao"]) {
    await page.goto("/" + route);
    await page.locator("h1").waitFor();
    await shot(route);
  }
  await page.goto("/");
  await page.getByLabel("Alternar tema").click();
  await shot("escuro", true);
  await page.addStyleTag({ content: "html { zoom: 200% }" });
  await shot("zoom");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 300,
    downloadThroughput: 300000,
    uploadThroughput: 75000,
  });
  const start = performance.now();
  await page.goto("/planos", { timeout: 60000 });
  await page.locator("h1").waitFor();
  console.log("Rede simulada", Math.round(performance.now() - start), "ms");
  await shot("rede");
} finally {
  await browser.close();
}
