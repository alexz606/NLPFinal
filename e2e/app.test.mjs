// Browser e2e on the plan's data-testid contract (docs/plan.md section 6).
// Run: node --test --test-concurrency=1 e2e/   (BASE_URL optional). CDN tests skip only with OFFLINE=1.
import { test, before, after, describe } from "node:test";
import assert from "node:assert/strict";
import { startServer, launch, newPage, route, siteBuilt, checkRemote, indexJson, textJson, evalJson, liveExpected, CDN_SKIP } from "./helpers.mjs";

let server, browser;
const notBuilt = siteBuilt();
const PYODIDE_RE = /pyodide(\.asm|\.mjs)|nltk_data\.zip|worker\.mjs/;
const tid = (p, id) => p.getByTestId(id);
const visible = async (loc, msg) => assert.ok(await loc.first().isVisible(), msg);

before(async () => {
  assert.equal(notBuilt, null, notBuilt ?? "");
  server = await startServer();
  const remote = await checkRemote(server.base);
  assert.equal(remote, null, remote ?? "");
  browser = await launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(hash) {
  const page = await newPage(browser, server.base);
  await page.goto(route(server.base, hash));
  return page;
}
const noErrors = (page, ignoreCdn = false) => {
  const errs = page.log.errors.filter((e) => !(ignoreCdn && /cdn\.jsdelivr|ERR_/.test(e)));
  assert.deepEqual(errs, [], "console/page errors");
};

describe("Library #/", () => {
  test("shows a card per text, grouped, with nav and footer", async () => {
    const page = await open("/");
    const idx = await indexJson();
    await tid(page, "text-card-" + idx.texts[0].id).waitFor();
    for (const t of idx.texts) await visible(tid(page, `text-card-${t.id}`), `card ${t.id}`);
    for (const g of idx.groups) await visible(tid(page, `library-group-${g.id}`), `group ${g.id}`);
    assert.equal(await page.locator('[data-testid^="text-card-"]').count(), idx.texts.length);
    for (const n of ["nav-library", "nav-analyze", "nav-about", "nav-resources", "footer-repo-link", "footer-guide-link"])
      await visible(tid(page, n), n);
    noErrors(page, true);
  });

  test("does NOT load Pyodide on Library", async () => {
    const page = await open("/");
    await tid(page, "text-card-" + (await indexJson()).texts[0].id).waitFor();
    await page.waitForTimeout(1500);
    const bad = page.log.requests.filter((u) => /pyodide(\.asm|\.mjs)|nltk_data\.zip|worker\.mjs/.test(u));
    assert.deepEqual(bad, []);
  });

  test("clicking a card opens the detail route", async () => {
    const page = await open("/");
    const id = "speech-1961-kennedy";
    await tid(page, `text-card-${id}`).click();
    await page.waitForURL(new RegExp(`#/text/${id}$`));
    await tid(page, "text-title").waitFor();
  });
});

describe("Text detail #/text/<id>", () => {
  for (const id of ["speech-1961-kennedy", "song-amazing-grace", "review-pos-cv000-29590"]) {
    test(`panels render for ${id}`, async () => {
      const page = await open(`/text/${id}`);
      const d = await textJson(id);
      await tid(page, "text-title").waitFor();
      assert.match(await tid(page, "text-title").innerText(), new RegExp(d.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      for (const t of ["section-sentiment-chart", "section-richness-chart", "top-words", "lemma-richness", "entities-people",
        "entities-places", "entities-groups", "noun-phrases", "aspects", "sentence-text"]) await visible(tid(page, t), t);
      if (d.nltk.collocations.length) await visible(tid(page, "collocations"), "collocations");
      // every chart container carries a data table with the same numbers (accessible fallback)
      for (const c of ["section-sentiment-chart", "section-richness-chart"])
        assert.ok((await tid(page, c).locator("table").count()) >= 1, `${c} has a <table>`);
      // source badges: NLTK and spaCy panels are labelled
      assert.ok((await page.locator('[data-source="nltk"]').count()) >= 1);
      assert.ok((await page.locator('[data-source="spacy"], [data-source="nltk+spacy"]').count()) >= 1);
      assert.ok((await page.locator(".badge-spacy").count()) >= 1 && (await page.locator(".badge-nltk").count()) >= 1);
      noErrors(page, true);
    });
  }

  test("sentence list shows the text via textContent and one entry per sentence", async () => {
    const id = "song-amazing-grace";
    const page = await open(`/text/${id}`);
    const d = await textJson(id);
    const n = d.sections.flatMap((s) => s.sentences).length;
    await tid(page, "sentence-text").first().waitFor();
    assert.ok((await tid(page, "sentence-text").first().innerText()).length > 0);
    assert.equal(await page.locator('[data-testid="sentence-text"] .sent').count(), n, "one .sent span per sentence in the JSON");
  });

  test("chart canvases render when Chart.js loads", { skip: CDN_SKIP }, async () => {
    const page = await open("/text/speech-1961-kennedy");
    await page.waitForFunction(() => !!window.Chart, null, { timeout: 15000 });
    await page.locator('[data-testid="section-sentiment-chart"] canvas').first().waitFor();
    const box = await page.locator('[data-testid="section-sentiment-chart"] canvas').first().boundingBox();
    assert.ok(box.width > 100 && box.height > 50);
    noErrors(page);
  });

  test("unknown text id shows not-found", async () => {
    const page = await open("/text/does-not-exist");
    await tid(page, "not-found").waitFor();
  });
});

describe("About, Resources, not-found, nav", () => {
  test("About shows eval table and confusion matrix (needs eval.json)", async () => {
    const ev = await evalJson(); // from the URL under test (BASE_URL) or site/data on disk
    const page = await open("/about");
    await tid(page, "eval-table").waitFor();
    await visible(tid(page, "confusion-matrix"), "confusion-matrix");
    const head = ev.results.find((r) => r.id === ev.headline);
    const txt = await tid(page, "eval-table").innerText();
    assert.ok(txt.includes(head.accuracy.toFixed(3)) || txt.includes((head.accuracy * 100).toFixed(1)), "headline accuracy shown");
    noErrors(page, true);
  });

  test("Resources lists https links, all open safely", async () => {
    const page = await open("/resources");
    await tid(page, "resources-list").waitFor();
    const hrefs = await tid(page, "resources-list").locator("a").evaluateAll((as) => as.map((a) => [a.href, a.rel, a.target]));
    assert.ok(hrefs.length >= 10, `only ${hrefs.length} links`);
    for (const [h, rel, target] of hrefs) {
      assert.match(h, /^https:\/\//);
      if (target === "_blank") assert.match(rel, /noopener/);
    }
    for (const must of ["nltk.org", "spacy.io", "pyodide.org", "chartjs.org", "docs.netlify.com"])
      assert.ok(hrefs.some(([h]) => h.includes(must)), `resource ${must}`);
  });

  test("unknown route shows not-found", async () => {
    const page = await open("/nope");
    await tid(page, "not-found").waitFor();
  });

  test("header nav moves between views", async () => {
    const page = await open("/");
    await tid(page, "nav-about").click();
    await page.waitForURL(/#\/about$/);
    await tid(page, "nav-resources").click();
    await page.waitForURL(/#\/resources$/);
    await tid(page, "nav-analyze").click();
    await page.waitForURL(/#\/analyze$/);
    await tid(page, "nav-library").click();
    await page.waitForURL(/#\/$/);
  });

  test("keyboard: Tab reaches the nav links and focus is visible", async () => {
    const page = await open("/");
    await tid(page, "nav-library").waitFor();
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      const t = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
      if (t) seen.add(t);
    }
    for (const n of ["nav-library", "nav-analyze", "nav-about", "nav-resources"]) assert.ok(seen.has(n), `Tab reaches ${n}`);
    const outline = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement);
      return { w: s.outlineWidth, st: s.outlineStyle, sh: s.boxShadow };
    });
    assert.ok(outline.st !== "none" && parseFloat(outline.w) > 0 || outline.sh !== "none", "visible focus indicator");
  });
});

describe("Pyodide is requested only by Analyze", () => {
  for (const [name, hash] of [["Library", "/"], ["Text detail", "/text/speech-1961-kennedy"], ["About", "/about"], ["Resources", "/resources"]]) {
    test(`${name} never requests Pyodide`, async () => {
      const page = await open(hash);
      await page.waitForLoadState("load");
      await page.waitForTimeout(1500);
      assert.deepEqual(page.log.requests.filter((u) => PYODIDE_RE.test(u)), []);
    });
  }
});

describe("Analyze #/analyze", () => {
  test("form, spaCy-unavailable note, empty submit gives an error; Pyodide warms up on open", async () => {
    const page = await open("/analyze");
    await tid(page, "analyze-input").waitFor();
    for (const t of ["analyze-input", "analyze-kind", "analyze-submit", "analyze-status"]) await visible(tid(page, t), t);
    assert.equal(await tid(page, "spacy-unavailable").count(), 0, "spacy-unavailable appears only after a result");
    assert.equal(await tid(page, "lemma-richness").count(), 0, "no separate lemma-richness panel on Analyze");
    // Analyze intentionally calls warmUp() on open: Pyodide must be requested here.
    for (let i = 0; i < 60 && !page.log.requests.some((u) => PYODIDE_RE.test(u)); i++) await page.waitForTimeout(250);
    assert.ok(page.log.requests.some((u) => PYODIDE_RE.test(u)), "Analyze view should load Pyodide (warmUp)");
    await tid(page, "analyze-submit").click();
    await tid(page, "analyze-error").waitFor();
    assert.ok((await tid(page, "analyze-error").innerText()).trim().length > 0);
  });

  test("status region is a polite live region", async () => {
    const page = await open("/analyze");
    const el = tid(page, "analyze-status");
    await el.waitFor({ state: "attached" });
    const [role, live] = await el.evaluate((e) => [e.getAttribute("role") || e.closest("[role]")?.getAttribute("role"),
      e.getAttribute("aria-live") || e.closest("[aria-live]")?.getAttribute("aria-live")]);
    assert.ok(role === "status" || live === "polite", `role=${role} aria-live=${live}`);
  });

  test("input over 20000 chars is rejected with a visible error", async () => {
    const page = await open("/analyze");
    await tid(page, "analyze-input").fill("word. ".repeat(3500));
    await tid(page, "analyze-submit").click();
    await tid(page, "analyze-error").waitFor();
    assert.match(await tid(page, "analyze-error").innerText(), /(longer than|limit is) 20,?000/);
  });

  test("live analysis equals CPython (first run downloads Pyodide)", { skip: CDN_SKIP, timeout: 120000 }, async () => {
    const text = "The acting was not great, but the soundtrack is AMAZING! I loved it.\n\nWorst ending ever. Terrible plot!";
    const ref = liveExpected(); // committed CPython values: tests/fixtures/live_expected.json
    assert.equal(ref.text, text, "fixture text must match the text typed here");
    const page = await open("/analyze");
    await tid(page, "analyze-input").fill(text);
    await tid(page, "analyze-kind").selectOption("review");
    await tid(page, "analyze-submit").click();
    await tid(page, "analyze-results").waitFor({ timeout: 90000 });
    const shown = await tid(page, "analyze-results").innerText();
    // exact per-sentence values from data-compound, compared at full precision with the CPython fixture
    const sents = page.locator('[data-testid="sentence-text"] .sent');
    assert.equal(await sents.count(), ref.n_sentences, "sentence count equals CPython");
    const got = (await sents.evaluateAll((els) => els.map((e) => e.getAttribute("data-compound")))).map(Number);
    assert.deepEqual(got, ref.sentence_compounds, "sentence compounds equal CPython");
    // overall mean is displayed to 2 decimals (ui-spec 5.2)
    const c = ref.compound_mean;
    const two = `${c >= 0 ? "+" : "-"}${Math.abs(c).toFixed(2)}`;
    assert.ok(shown.includes(two) || shown.includes(c.toFixed(4)), `mean ${two} not found in results text`);
    assert.match(await tid(page, "spacy-unavailable").innerText(), /spaCy runs only at build time/);
    for (const t of ["section-sentiment-chart", "top-words", "sentence-text"]) await visible(tid(page, t), t);
    await visible(tid(page, "spacy-unavailable"), "spacy-unavailable");
    assert.equal(await tid(page, "analyze-error").count(), 0, "no error shown");
    assert.equal(await tid(page, "spacy-unavailable").count(), 1, "exactly one combined spaCy-unavailable panel");
    assert.equal(await tid(page, "lemma-richness").count(), 0, "no lemma-richness panel on Analyze (ui-spec 5.3)");
    assert.equal(await tid(page, "entities-people").count(), 0, "no spaCy panels for live text");
    noErrors(page);
  });

  test("user text is never interpreted as HTML (XSS)", { skip: CDN_SKIP, timeout: 120000 }, async () => {
    const page = await open("/analyze");
    const evil = `<img src=x onerror="window.__xss=1"> Great <script>window.__xss=2</script> film! Awful ending.`;
    await tid(page, "analyze-input").fill(evil);
    await tid(page, "analyze-submit").click();
    await tid(page, "analyze-results").waitFor({ timeout: 90000 });
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    assert.equal(await page.locator("[data-testid=analyze-results] img").count(), 0);
  });
});
