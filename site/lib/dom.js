// Safe DOM helpers. Everything goes in through textContent / text nodes; there is no innerHTML anywhere.

export const MINUS = "−";

export function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "testid") node.setAttribute("data-testid", value);
      else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  append(node, children);
  return node;
}

export function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

export function sr(text) {
  return el("span", { class: "sr-only", text });
}

let uid = 0;
export function nextId(prefix) {
  uid += 1;
  return `${prefix}-${uid}`;
}

// ---- numbers -------------------------------------------------------------

export function signed(value, digits = 2) {
  const n = Number(value);
  const abs = Math.abs(n).toFixed(digits);
  if (Number(abs) === 0) return abs;
  return (n < 0 ? MINUS : "+") + abs;
}

export function int(value) {
  return Number(value).toLocaleString("en-US");
}

export function pct(share, digits = 0) {
  return `${(share * 100).toFixed(digits)}%`;
}

export function plural(n, one, many) {
  return `${int(n)} ${n === 1 ? one : many}`;
}

// ---- tone ----------------------------------------------------------------

const TONES = {
  positive: { glyph: "▲", word: "Positive", cls: "pos" },
  neutral: { glyph: "●", word: "Neutral", cls: "neu" },
  negative: { glyph: "▼", word: "Negative", cls: "neg" },
};

export function toneLabel(compound) {
  if (compound >= 0.05) return "positive";
  if (compound <= -0.05) return "negative";
  return "neutral";
}

export function toneInfo(label) {
  return TONES[label] || TONES.neutral;
}

// "▲ Positive +0.42" (glyph, word, signed number), or the dense form "▼ −0.31 Negative".
export function toneText(compound, label, dense = false) {
  const t = toneInfo(label || toneLabel(compound));
  return dense ? `${t.glyph} ${signed(compound)} ${t.word}` : `${t.glyph} ${t.word} ${signed(compound)}`;
}

export function toneSpan(compound, label, dense = false) {
  const t = toneInfo(label || toneLabel(compound));
  return el("span", { class: `tone tone-${t.cls}` }, el("span", { class: "tone-glyph", "aria-hidden": "true", text: t.glyph }), ` ${dense ? `${signed(compound)} ${t.word}` : `${t.word} ${signed(compound)}`}`);
}

// ---- badges --------------------------------------------------------------

export function badge(kind) {
  return kind === "nltk"
    ? el("span", { class: "badge badge-nltk", text: "NLTK" })
    : el("span", { class: "badge badge-spacy", text: "spaCy" });
}

export function badges(source) {
  if (source === "nltk+spacy") {
    return el("span", { class: "badges" }, badge("spacy"), el("span", { class: "badge-plus", text: "+" }), badge("nltk"));
  }
  return el("span", { class: "badges" }, badge(source));
}

// ---- links ---------------------------------------------------------------

export function externalLink(href, label, attrs = {}) {
  const safe = /^https:\/\//.test(href) ? href : "#/resources";
  return el(
    "a",
    { href: safe, target: "_blank", rel: "noopener noreferrer", ...attrs },
    label,
    el("span", { "aria-hidden": "true", text: " ↗" }),
    sr(" (opens in a new tab)"),
  );
}

// ---- tooltip button ------------------------------------------------------

let openTip = null; // only one tip is open at a time: {hide}

// `name` is the plain name used in the button's aria-label ("What is overall tone?"), separate from the visible label.
export function tip(name, text) {
  const id = nextId("tip");
  const tipEl = el("span", { role: "tooltip", id, class: "tip-box", hidden: true, text });
  const button = el("button", {
    type: "button",
    class: "tip",
    "aria-describedby": id,
    "aria-label": `What is ${name}?`,
    text: "?",
  });
  const wrap = el("span", { class: "tip-wrap" }, button, tipEl);

  // The box is position: fixed (computed from the button's rect) so a scroll container cannot clip it,
  // and it is clamped inside the viewport.
  function place() {
    const r = button.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const w = tipEl.offsetWidth;
    const h = tipEl.offsetHeight;
    const left = Math.max(8, Math.min(r.left, vw - w - 8));
    const below = r.bottom + 2;
    const top = below + h > vh - 8 && r.top - h - 2 >= 8 ? r.top - h - 2 : below;
    tipEl.style.left = `${left}px`;
    tipEl.style.top = `${top}px`;
  }
  const onKey = (e) => { if (e.key === "Escape") hide(); };
  const onOutside = (e) => { if (!wrap.contains(e.target)) hide(); };
  function show() {
    if (openTip && openTip !== hide) openTip();
    if (!tipEl.hidden) { place(); return; }
    tipEl.hidden = false;
    place();
    openTip = hide;
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
  }
  function hide() {
    if (tipEl.hidden) return;
    tipEl.hidden = true;
    if (openTip === hide) openTip = null;
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("pointerdown", onOutside);
    window.removeEventListener("scroll", place, true);
    window.removeEventListener("resize", place);
  }
  button.addEventListener("focus", show);
  button.addEventListener("blur", hide);
  button.addEventListener("click", show); // click and tap only ever show; Esc, blur or a tap elsewhere hide
  wrap.addEventListener("mouseenter", show);
  wrap.addEventListener("mouseleave", () => { if (document.activeElement !== button) hide(); });
  return wrap;
}

// ---- status / error boxes --------------------------------------------------

export function loadingBlock(message, skeletons = 0, skeletonHeight = 168) {
  const box = el("div", { class: "loading" }, el("p", { role: "status", class: "loading-text", text: message }));
  if (skeletons) {
    const grid = el("div", { class: "card-grid", "aria-hidden": "true" });
    for (let i = 0; i < skeletons; i++) grid.append(el("div", { class: "skeleton", style: `height:${skeletonHeight}px` }));
    box.append(grid);
  } else {
    box.append(el("div", { class: "skeleton", "aria-hidden": "true", style: "height:120px" }));
  }
  return box;
}

export function errorBlock(what, onRetry) {
  return el(
    "div",
    { class: "error-box", role: "alert" },
    el("p", {}, el("strong", { text: "Error: " }), `Couldn't load ${what}. Check your connection and try again.`),
    onRetry ? el("button", { type: "button", class: "btn", onclick: onRetry, text: "Retry" }) : null,
    el(
      "p",
      { class: "muted small" },
      "If you opened this file directly from your computer, start a local web server instead (see the ",
      externalLink("https://github.com/alexz606/NLPFinal/blob/main/docs/GUIDE.md", "Guide"),
      ").",
    ),
  );
}
