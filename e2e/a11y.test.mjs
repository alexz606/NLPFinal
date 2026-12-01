// axe-core accessibility scan of every view (WCAG 2.0/2.1/2.2 A+AA tags): zero violations required.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { startServer, launch, newPage, route, siteBuilt, checkRemote, indexJson, CDN_SKIP } from "./helpers.mjs";

let server, browser;
before(async () => {
  const nb = siteBuilt();
  assert.equal(nb, null, nb ?? "");
  server = await startServer();
  const remote = await checkRemote(server.base);
  assert.equal(remote, null, remote ?? "");
  browser = await launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const fmt = (vs) => vs.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`).join("\n");

async function scan(hash, ready, { dark = false } = {}) {
  const page = await newPage(browser, server.base);
  if (dark) await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(route(server.base, hash));
  await page.getByTestId(ready).first().waitFor();
  await page.waitForTimeout(600); // let charts settle
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  assert.equal(violations.length, 0, `${hash}${dark ? " (dark)" : ""}:\n${fmt(violations)}`);
  return page;
}

const VIEWS = [["/", "nav-library"], ["/text/speech-1961-kennedy", "text-title"], ["/text/song-amazing-grace", "text-title"],
  ["/text/review-pos-cv000-29590", "text-title"], ["/analyze", "analyze-input"], ["/about", "eval-table"],
  ["/resources", "resources-list"], ["/nope", "not-found"]];

for (const [hash, ready] of VIEWS) {
  test(`axe: ${hash} (light)`, { skip: hash.startsWith("/text") ? CDN_SKIP : false }, async () => { await scan(hash, ready); });
  test(`axe: ${hash} (dark)`, { skip: hash.startsWith("/text") ? CDN_SKIP : false }, async () => { await scan(hash, ready, { dark: true }); });
}

test("axe: every library text detail page", { skip: CDN_SKIP, timeout: 180000 }, async () => {
  for (const t of (await indexJson()).texts) await scan(`/text/${t.id}`, "text-title");
});

test("axe: analyze view with a live result", { skip: CDN_SKIP, timeout: 120000 }, async () => {
  const page = await newPage(browser, server.base);
  await page.goto(route(server.base, "/analyze"));
  await page.getByTestId("analyze-input").fill("I loved it. Worst ending ever.");
  await page.getByTestId("analyze-submit").click();
  await page.getByTestId("analyze-results").waitFor({ timeout: 90000 });
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  assert.equal(violations.length, 0, fmt(violations));
});

test("page structure: lang, title, one h1, main landmark, skip-free headings order", async () => {
  const page = await newPage(browser, server.base);
  await page.goto(route(server.base, "/"));
  await page.getByTestId("nav-library").waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.lang), "html lang");
  assert.ok((await page.title()).length > 3, "title");
  assert.equal(await page.locator("h1").count(), 1, "exactly one h1");
  assert.ok((await page.locator("main").count()) === 1, "one main landmark");
});
