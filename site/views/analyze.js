import { el, clear, int, badge } from "../lib/dom.js";
import { renderResult } from "../lib/panels.js";

const LIMIT = 20000;
const EXAMPLE = "Amazing grace! How sweet the sound\nThat saved a wretch like me!\nI once was lost, but now am found;\nWas blind, but now I see.";
const HINTS = {
  speech: "Split into paragraphs, then sentences.",
  lyrics: "Split into stanzas (blank-line gaps), one line at a time.",
  review: "Split into paragraphs, then sentences.",
};
const STAGE_TEXT = {
  pyodide: "Starting Python in your browser…",
  nltk: "Loading the language tools (NLTK)…",
  data: "Loading word lists and sentence data…",
  module: "Preparing the analyzer…",
  analyze: "Reading your text…",
};
const STAGE_ORDER = ["pyodide", "nltk", "data", "module", "analyze", "ready"];
const GETTING_READY = "Getting ready. The first time, your browser downloads the analyzer; next time it is much faster.";
const WARM_FAILED = "The analyzer couldn't be downloaded yet. It will try again when you press Analyze.";
const count = (s) => [...s].length; // code points, the same unit the worker uses

let clientPromise = null;
function client() {
  // Dynamic import: the Pyodide client is only fetched on this view.
  if (!clientPromise) clientPromise = import("../pyodide-client.js").catch((e) => { clientPromise = null; throw e; });
  return clientPromise;
}

export async function render(main, ctx) {
  const h1 = el("h1", { text: "Analyze your own speech or lyrics", tabindex: "-1" });
  const kind = el("select", { id: "kind", testid: "analyze-kind" },
    el("option", { value: "speech", text: "Speech or essay" }),
    el("option", { value: "lyrics", text: "Song lyrics" }),
    el("option", { value: "review", text: "Review" }));
  const hint = el("p", { id: "kind-hint", class: "muted small", text: HINTS.speech });
  const input = el("textarea", { id: "text", rows: "10", testid: "analyze-input", "aria-describedby": "counter", spellcheck: "false" });
  const counter = el("span", { id: "counter", class: "counter", text: `0 / ${int(LIMIT)} characters` });
  const exampleBtn = el("button", { type: "button", class: "btn btn-secondary", text: "Use an example" });
  const submit = el("button", { type: "submit", class: "btn btn-primary", testid: "analyze-submit", text: "Analyze" });
  const progress = el("progress", { max: "100", value: "0", "aria-label": "Loading the analyzer", hidden: true });
  const status = el("p", { class: "status", role: "status", "aria-live": "polite", testid: "analyze-status" });
  const detail = el("p", { class: "muted small status-detail" });
  const errorHost = el("div");
  const resultsHost = el("div");
  const form = el("form", { novalidate: true },
    el("div", { class: "field" }, el("label", { for: "kind", text: "What kind of text is it?" }), kind, hint),
    el("div", { class: "field" }, el("label", { for: "text", text: "Your text" }), input,
      el("div", { class: "counter-row" }, counter, exampleBtn)),
    el("div", { class: "actions" }, submit, progress), status, detail);

  main.append(
    h1,
    el("p", {}, "Paste a speech, essay or song lyrics. It runs in your browser: your text is not uploaded anywhere. ", badge("nltk")),
    el("p", {}, badge("spacy"), " runs only when the site is built, so people, places and phrases are not available here."),
    form, errorHost, resultsHost);
  ctx.ready(h1, "Analyze your own speech or lyrics");

  let busy = false;
  let warmed = false;
  let rank = -1; // highest known stage announced so far
  let warmDone = false;

  function setStatus(text, detailText = "") {
    if (status.textContent !== text) status.textContent = text;
    detail.textContent = detailText ? detailText.slice(0, 160) : "";
  }

  function onProgress(p) {
    if (!ctx.isCurrent()) return;
    progress.hidden = false;
    const hasPct = typeof p.pct === "number" && Number.isFinite(p.pct);
    if (hasPct) progress.value = Math.max(Number(progress.getAttribute("value")) || 0, Math.min(100, p.pct)); // never goes backwards
    else progress.removeAttribute("value"); // indeterminate
    detail.textContent = p.message ? String(p.message).slice(0, 160) : "";
    const r = STAGE_ORDER.indexOf(p.stage);
    // Unknown stage: keep the previous text. Repeated or out-of-order stage: do not touch the live region.
    if (r <= rank) return;
    rank = r;
    setStatus(p.stage === "ready" ? "Analyzer ready." : `${STAGE_TEXT[p.stage]}${hasPct ? ` ${Math.round(p.pct)}%` : ""}`, p.message || "");
  }

  function updateCounter() {
    const n = count(input.value);
    const over = n > LIMIT;
    counter.textContent = over ? `${int(n)} / ${int(LIMIT)} characters: too long` : `${int(n)} / ${int(LIMIT)} characters`;
    counter.classList.toggle("over", over);
  }

  function warmFailed() {
    warmed = false;
    if (ctx.isCurrent() && !busy) { progress.hidden = true; rank = -1; setStatus(WARM_FAILED); }
  }

  async function warm() {
    if (warmed) return;
    warmed = true;
    try {
      const c = await client();
      if (!c.isSupported()) return;
      c.warmUp(onProgress).then(() => {
        warmDone = true;
        if (ctx.isCurrent() && !busy) { progress.hidden = true; setStatus("Analyzer ready."); }
      }, warmFailed);
    } catch (e) { warmFailed(); }
  }

  function showError(code, message, retry, n) {
    const texts = {
      empty: "There are no words to analyze. Paste some text and try again.",
      too_long: `The text is longer than ${int(LIMIT)} characters (yours has ${int(n || count(input.value))}; the limit is roughly 3,000 words). Shorten it and try again.`,
      wasm_unsupported: "This browser can't run the analyzer (it needs WebAssembly). Try a current version of Chrome, Edge, Firefox or Safari. You can still browse the Library.",
      load_failed: "The analyzer couldn't be downloaded. Check your connection and try again.",
      python_error: "Something went wrong while analyzing your text. Try again, or try a shorter text.",
    };
    const box = el("div", { class: "error-box", role: "alert", id: "analyze-error", testid: "analyze-error" },
      el("p", {}, el("span", { "aria-hidden": "true", text: "! " }), el("strong", { text: "Error: " }), texts[code] || "Something unexpected happened."));
    if (code === "wasm_unsupported") box.append(el("p", {}, el("a", { href: "#/", text: "Go to the Library" })));
    if (code === "empty" || code === "too_long") {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", "counter analyze-error");
    } else {
      if (code !== "wasm_unsupported") box.append(el("button", { type: "button", class: "btn", text: "Try again", onclick: retry }));
      if (message && code !== "load_failed" && code !== "wasm_unsupported") {
        box.append(el("details", {}, el("summary", { text: "Technical details" }), el("pre", { text: String(message).slice(0, 2000) })));
      }
    }
    clear(errorHost).append(box);
    if (code === "empty" || code === "too_long") input.focus();
  }

  async function run() {
    if (busy) return;
    clear(errorHost);
    const text = input.value;
    if (text.trim() === "") { setStatus(""); showError("empty"); return; }
    if (count(text) > LIMIT) { setStatus(""); showError("too_long"); return; }
    busy = true;
    submit.disabled = true;
    submit.textContent = "Analyzing…";
    resultsHost.setAttribute("aria-busy", "true");
    resultsHost.classList.add("dim");
    if (warmDone) rank = -1;
    if (warmDone) progress.value = 0;
    progress.hidden = false;
    setStatus(warmDone ? "Reading your text…" : GETTING_READY);
    try {
      const c = await client();
      const data = await c.analyzeText(text, kind.value, onProgress);
      if (!ctx.isCurrent()) return;
      clear(resultsHost);
      const wrap = el("section", { class: "results", testid: "analyze-results", "aria-labelledby": "results-h" });
      const h2 = el("h2", { id: "results-h", text: "Results for your text", tabindex: "-1" });
      wrap.append(h2);
      renderResult(data, wrap);
      resultsHost.append(wrap);
      setStatus("Done. Results are below.");
      h2.focus();
    } catch (err) {
      if (!ctx.isCurrent()) return;
      const code = err && err.code ? err.code : "unexpected";
      if (code === "load_failed" || code === "wasm_unsupported") warmed = false;
      setStatus("");
      showError(code, err && err.message, () => run(), err && Number.isFinite(err.n) ? err.n : count(input.value));
    } finally {
      busy = false;
      submit.disabled = false;
      submit.textContent = "Analyze";
      progress.hidden = true;
      resultsHost.removeAttribute("aria-busy");
      resultsHost.classList.remove("dim");
    }
  }

  kind.addEventListener("change", () => { hint.textContent = HINTS[kind.value]; });
  input.addEventListener("input", () => {
    updateCounter();
    input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", "counter");
  });
  input.addEventListener("focus", warm);
  exampleBtn.addEventListener("click", () => {
    input.value = EXAMPLE;
    kind.value = "lyrics";
    hint.textContent = HINTS.lyrics;
    updateCounter();
    input.focus();
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); warm(); run(); });
  submit.addEventListener("click", warm);

  // Start loading the analyzer as soon as the view opens, so it downloads while the user types.
  client().then((c) => {
    if (!ctx.isCurrent()) return;
    if (!c.isSupported()) {
      form.hidden = true;
      errorHost.append(el("div", { class: "error-box", role: "alert" },
        el("p", {}, el("strong", { text: "Error: " }), c.UNSUPPORTED_MESSAGE),
        el("p", {}, el("a", { href: "#/", text: "Go to the Library" }))));
    } else {
      setStatus(GETTING_READY);
      warm();
    }
  }, () => {});
}
