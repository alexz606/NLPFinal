import { el, clear, loadingBlock, errorBlock, int, signed, nextId, badges, tip } from "../lib/dom.js";
import { loadContent, loadEval, loadBuildInfo } from "../lib/data.js";
import { howNote } from "../lib/panels.js";

const METHOD = {
  document: "Whole review scored in one go",
  sentence_mean: "Each sentence scored, then averaged (what this app shows)",
  sentence: "One short snippet at a time",
};
const LABEL_WORD = { neg: "negative", pos: "positive" };

function testName(r) {
  const noun = r.unit === "sentence" ? "snippets" : "reviews";
  return `${int(r.n)} ${r.subset === "sample" ? "sample " : ""}${noun}`;
}
const pct1 = (v) => `${(v * 100).toFixed(1)}%`;

function evalPanel(ev, build) {
  const p = el("section", { class: "panel", "data-source": "nltk", "aria-labelledby": "eval-h" },
    el("div", { class: "panel-head" }, el("h2", { id: "eval-h", text: "How well does the tone score work?" }), badges("nltk")),
    howNote("We scored 200 movie reviews whose rating we already know and counted how often the tone verdict matched."));
  const head = ev.results.find((r) => r.id === ev.headline) || ev.results[0];
  const hl = head.confusion.labels;
  const rowSums = head.confusion.matrix.map((row) => row.reduce((a, b) => a + b, 0));
  const nPos = rowSums[hl.indexOf("pos")];
  const nNeg = rowSums[hl.indexOf("neg")];
  const balanced = rowSums.length > 1 && rowSums.every((v) => v === rowSums[0]);
  const chance = Math.round(100 / hl.length);
  p.append(
    el("p", { class: "headline" }, el("strong", { class: "big", text: `About ${Math.round(head.accuracy * 100)}% right` }),
      ` on ${int(head.n)} movie reviews (${int(nPos)} positive, ${int(nNeg)} negative)`),
    balanced ? el("p", { text: `Guessing at random would score ${chance}%.` }) : null);

  const tbody = el("tbody");
  for (const r of ev.results) {
    const isHead = r.id === ev.headline;
    const name = el("th", { scope: "row" }, isHead ? el("strong", { text: testName(r) }) : testName(r), isHead ? el("span", { class: "tag", text: "This app" }) : null);
    tbody.append(el("tr", { class: isHead ? "headline-row" : null, "data-id": r.id }, name,
      el("td", { class: "num", text: int(r.n) }),
      el("td", { text: METHOD[r.method] || r.method }),
      el("td", { class: "num", text: signed(r.threshold) }),
      el("td", { class: "num" }, isHead ? el("strong", { text: pct1(r.accuracy) }) : pct1(r.accuracy))));
  }
  const th = (t, tipText, name) => el("th", { scope: "col" }, tipText ? el("span", { class: "label-tip" }, t, tip(name || t, tipText)) : t);
  p.append(el("div", { class: "table-scroll", role: "region", tabindex: "0", "aria-label": "Test results table" },
    el("table", { class: "data-table", testid: "eval-table" },
      el("caption", { text: "How often the tone verdict matches the reviewer's rating. Accuracy is rounded to one decimal; the headline above is rounded to a whole number." }),
      el("thead", {}, el("tr", {}, th("Test"), th("Texts checked"), th("How the tone is turned into a verdict"),
        th("Cut-off", "Scores at or above this count as positive; below it, negative."),
        th("Accuracy", balanced ? `How often the tone verdict matches the reviewer's own rating. Guessing at random would score ${chance}%.` : "How often the tone verdict matches the reviewer's own rating."))),
      tbody)));

  // precision and recall
  const prRows = [];
  for (const r of ev.results) {
    for (const lab of ["pos", "neg"]) {
      const m = r.per_label[lab];
      if (m) prRows.push(el("tr", {}, el("th", { scope: "row", text: testName(r) }), el("td", { text: LABEL_WORD[lab] }),
        el("td", { class: "num", text: pct1(m.precision) }), el("td", { class: "num", text: pct1(m.recall) }), el("td", { class: "num", text: pct1(m.f1) })));
    }
  }
  p.append(el("details", { class: "numbers" }, el("summary", { text: "Show precision and recall" }),
    el("div", { class: "table-scroll", role: "region", tabindex: "0", "aria-label": "Precision and recall table" },
      el("table", { class: "data-table" }, el("caption", { class: "sr-only", text: "Precision, recall and balance per verdict" }),
        el("thead", {}, el("tr", {}, th("Test"), th("Verdict"),
          th("Of those called this, how many were right", "Precision: of the reviews we called positive, the share that really were.", "precision"),
          th("Of the real ones, how many we found", "Recall: of the reviews that really were positive, the share we caught.", "recall"),
          th("Balance of both", "F1: one number that is low if either of the two above is low.", "the balance of precision and recall"))),
        el("tbody", {}, prRows)))));
  p.append(el("details", { class: "numbers" }, el("summary", { text: "Notes on each test" }),
    el("ul", {}, ev.results.map((r) => el("li", {}, el("strong", { text: `${testName(r)}: ` }), r.description)))));

  // confusion matrix
  const cmHost = el("div");
  const sel = el("select", { id: "cm-select" }, ev.results.map((r) => el("option", { value: r.id, text: testName(r) + (r.id === ev.headline ? " (this app)" : "") })));
  sel.value = head.id;
  function drawMatrix() {
    const r = ev.results.find((x) => x.id === sel.value);
    const labels = r.confusion.labels;
    const m = r.confusion.matrix;
    const noun = r.unit === "sentence" ? "snippets" : "reviews";
    const sums = m.map((row) => row.reduce((a, b) => a + b, 0));
    const cell = (i, j) => el("td", { class: i === j ? "num correct" : "num" }, int(m[i][j]), i === j ? el("span", { class: "tag block", text: "correct" }) : null);
    const total = sums.reduce((a, b) => a + b, 0);
    const diag = m.reduce((a, row, i) => a + row[i], 0);
    clear(cmHost).append(el("div", { class: "table-scroll" }, el("table", { class: "data-table cm", testid: "confusion-matrix" },
      el("caption", { text: `Right and wrong answers: ${testName(r)}` }),
      el("thead", {}, el("tr", {}, el("th", { scope: "col", class: "sr-only", text: "Actual rating" }), ...labels.map((l) => el("th", { scope: "col", text: `Predicted ${LABEL_WORD[l] || l}` })))),
      el("tbody", {}, labels.map((l, i) => el("tr", {}, el("th", { scope: "row", text: `Actually ${LABEL_WORD[l] || l} (${int(sums[i])} ${noun})` }), ...labels.map((_, j) => cell(i, j))))))),
      el("p", { class: "muted", text: `Correct answers are on the diagonal (${m.map((row, i) => row[i]).join(" + ")} = ${int(diag)} of ${int(total)}).` }));
  }
  sel.addEventListener("change", drawMatrix);
  p.append(el("h3", { text: "Right and wrong answers" }), el("p", { class: "muted small", text: "Rows are what the reviewer said; columns are what the tool predicted." }),
    el("div", { class: "controls" }, el("label", { for: "cm-select", text: "Which test? " }), sel), cmHost);
  drawMatrix();

  // errors
  if (ev.errors && ev.errors.length) {
    p.append(el("h3", { text: "Where it gets it wrong" }),
      el("ul", { class: "errors" }, ev.errors.slice(0, 8).map((e) =>
        el("li", {}, `Reviewer said ${LABEL_WORD[e.gold] || e.gold}, tool said ${LABEL_WORD[e.predicted] || e.predicted} (score ${signed(e.score)})`,
          el("blockquote", { text: [...String(e.snippet)].slice(0, 200).join("") })))));
  }
  return p;
}

function versionsLine(b) {
  if (!b) return null;
  return el("p", { class: "muted small", text: `Tools and versions: NLTK ${b.nltk} · spaCy ${b.spacy} (${b.model}) · Pyodide ${b.pyodide} · Chart.js ${b.chartjs}` });
}

export async function render(main, ctx) {
  const h1 = el("h1", { text: "About the model", tabindex: "-1" });
  const body = el("div");
  main.append(h1, body);
  ctx.ready(h1, "About the model");
  async function load() {
    clear(body).append(loadingBlock("Loading the test results…"));
    const [about, ev, build] = await Promise.allSettled([loadContent("about"), loadEval(), loadBuildInfo()]);
    if (!ctx.isCurrent()) return;
    clear(body);
    const evalBox = ev.status === "fulfilled" ? evalPanel(ev.value, build.value) : errorBlock("the test results", load);
    if (about.status === "fulfilled") {
      const secs = about.value.sections || [];
      let placed = false;
      for (const s of secs) {
        body.append(el("section", { class: "prose", "aria-labelledby": `about-${s.id}` }, el("h2", { id: `about-${s.id}`, text: s.heading }), (s.paragraphs || []).map((t) => el("p", { text: t }))));
        if (s.id === "evaluation") { body.append(evalBox); placed = true; }
      }
      if (!placed) body.append(evalBox);
    } else {
      body.append(errorBlock("the About text", load), evalBox);
    }
    body.append(versionsLine(build.status === "fulfilled" ? build.value : null));
  }
  await load();
}
