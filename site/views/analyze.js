import { el, clear, int, badge, badges } from "../lib/dom.js";
import { renderResult, spacyUnavailablePanel, panel } from "../lib/panels.js";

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
const GETTING_READY = "Getting ready. The first time, your browser downloads the analyzer (a few megabytes); next time it is much faster.";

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
  const unavailable = spacyUnavailablePanel();
  main.append(unavailable);
  ctx.ready(h1, "Analyze your own speech or lyrics");

  let busy = false;
  let warmed = false;
  let lastStage = null;

  function setStatus(text, detailText = "") {
    if (status.textContent !== text) status.textContent = text;
    detail.textContent = detailText ? detailText.slice(0, 160) : "";
  }

  function onProgress(p) {
    if (!ctx.isCurrent()) return;
    progress.hidden = false;
    if (typeof p.pct === "number") progress.value = p.pct;
    if (p.stage !== lastStage) {
      lastStage = p.stage;
      setStatus(`${STAGE_TEXT[p.stage] || "Working…"}${typeof p.pct === "number" ? ` ${Math.round(p.pct)}%` : ""}`, p.message || "");
    }
  }

  function updateCounter() {
    const n = input.value.length;
    const over = n > LIMIT;
    counter.textContent = over ? `${int(n)} / ${int(LIMIT)} characters: too long` : `${int(n)} / ${int(LIMIT)} characters`;
    counter.classList.toggle("over", over);
  }

  async function warm() {
    if (warmed) return;
    warmed = true;
    try {
      const c = await client();
      if (!c.isSupported()) return;
      c.warmUp(onProgress).then(() => {
        if (ctx.isCurrent() && !busy) { progress.hidden = true; lastStage = null; setStatus("Analyzer ready."); }
      }, () => { warmed = false; });
    } catch (e) { warmed = false; }
  }

  function showError(code, message, retry) {
    const texts = {
      empty: "There are no words to analyze. Paste some text and try again.",
      too_long: `That text is ${int(input.value.length)} characters. The limit is ${int(LIMIT)} (roughly 3,000 words). Shorten it and try again.`,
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
    input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", "counter");
    const text = input.value;
    if (text.trim() === "") { setStatus(""); showError("empty"); return; }
    if (text.length > LIMIT) { setStatus(""); showError("too_long"); return; }
    busy = true;
    submit.disabled = true;
    submit.textContent = "Analyzing…";
    resultsHost.setAttribute("aria-busy", "true");
    resultsHost.classList.add("dim");
    lastStage = null;
    progress.value = 0;
    progress.hidden = false;
    setStatus(GETTING_READY);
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
      unavailable.remove();
      setStatus("Done. Results are below.");
      h2.focus();
    } catch (err) {
      if (!ctx.isCurrent()) return;
      const code = err && err.code ? err.code : "unexpected";
      if (code === "load_failed" || code === "wasm_unsupported") warmed = false;
      setStatus("");
      showError(code, err && err.message, () => run());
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
  input.addEventListener("input", updateCounter);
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
