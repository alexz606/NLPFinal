import { el, int, plural, signed, toneSpan, toneLabel, toneInfo, badge, loadingBlock, errorBlock, clear } from "../lib/dom.js";
import { loadIndex } from "../lib/data.js";

export function cardTitle(t) {
  if (t.group === "reviews") {
    const m = /\/(cv\d+_\d+)/.exec(t.title) || /(cv\d+)-(\d+)$/.exec(t.id);
    const id = m ? (m[2] ? `${m[1]}_${m[2]}` : m[1]) : t.id;
    return { title: "Sample review", sub: `ID ${id}` };
  }
  return { title: t.title, sub: [t.author, t.year].filter((v) => v !== null && v !== undefined).join(" · ") };
}

function meter(compound, label) {
  const pos = Math.max(0, Math.min(100, ((compound + 1) / 2) * 100));
  const cls = toneInfo(label).cls;
  return el("div", { class: "meter-wrap", "aria-hidden": "true" },
    el("span", { text: "−1" }),
    el("div", { class: "meter" },
      el("span", { class: "meter-tick" }),
      el("span", { class: `meter-dot meter-${cls}`, style: `left:${pos}%` })),
    el("span", { text: "+1" }));
}

function card(t) {
  const { title, sub } = cardTitle(t);
  const label = t.sentiment_label || toneLabel(t.compound_mean);
  const names = t.n_entities === 0 ? "No names found" : plural(t.n_entities, "name found", "names found");
  return el("a", { class: "card", href: `#/text/${encodeURIComponent(t.id)}`, testid: `text-card-${t.id}` },
    el("h3", { text: title }),
    sub ? el("p", { class: "muted small", text: sub }) : null,
    el("p", { class: "small", text: `${int(t.n_words)} words · ${plural(t.n_sections, "part", "parts")}` }),
    t.group === "reviews" && t.label ? el("p", { class: "small", text: `Reviewer's rating: ${t.label === "pos" ? "positive" : "negative"}` }) : null,
    el("p", { class: "small line" }, "Tone ", toneSpan(t.compound_mean, label), " ", badge("nltk")),
    meter(t.compound_mean, label),
    el("p", { class: "small line" }, `Vocabulary variety ${t.mattr === null ? "n/a" : t.mattr.toFixed(2)} `, badge("nltk")),
    el("p", { class: "small line" }, `${names} `, badge("spacy")));
}

export async function render(main, ctx) {
  const h1 = el("h1", { text: "Library", tabindex: "-1" });
  const body = el("div");
  main.append(
    h1,
    el("p", { text: "Pick a speech, a song, or a sample review. Every result shows which tool made it." }),
    el("p", { class: "legend-line" }, badge("nltk"), " counts and scores words   ", badge("spacy"), " finds people, places and phrases"),
    body);
  ctx.ready(h1, "Library");
  async function load() {
    clear(body).append(loadingBlock("Loading the library…", 6));
    let index;
    try {
      index = await loadIndex();
    } catch (e) {
      if (!ctx.isCurrent()) return;
      clear(body).append(errorBlock("the library", load));
      return;
    }
    if (!ctx.isCurrent()) return;
    clear(body);
    if (!index.texts || index.texts.length === 0) {
      body.append(el("div", { class: "panel" }, el("p", { text: "The library is empty. The site's data has not been built yet." })));
      return;
    }
    for (const g of index.groups) {
      const items = index.texts.filter((t) => t.group === g.id);
      if (!items.length) continue;
      const hid = `lib-${g.id}`;
      body.append(el("section", { class: "group", testid: `library-group-${g.id}`, "aria-labelledby": hid },
        el("h2", { id: hid, text: g.label }),
        el("div", { class: "card-grid" }, items.map(card))));
    }
  }
  await load();
}
