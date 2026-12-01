// Shared result panels. Text detail (built data) and Analyze (live data) both render through here,
// so a live result looks the same as a built one, minus the spaCy parts.

import {
  el, append, sr, int, pct, signed, plural, MINUS, nextId,
  toneInfo, toneLabel, toneSpan, toneText, badges, tip, externalLink,
} from "./dom.js";
import { chartAvailable, mountChart, toneChartConfig, varietyChartConfig, topWordsChartConfig } from "./charts.js";

// ---- small helpers -----------------------------------------------------------

// One word per place: Stanza (stanzas), Paragraph (paragraphs) or Part (equal_chunks or unknown).
export function partWord(rule, plural = false) {
  const one = rule === "stanzas" ? "Stanza" : rule === "paragraphs" ? "Paragraph" : "Part";
  return plural ? `${one}s` : one;
}

export function partWords(sections) {
  const rule = sections[0] && sections[0].rule;
  return { one: partWord(rule), many: partWord(rule, true).toLowerCase() };
}

function partList(indexes, words) {
  if (!indexes || indexes.length === 0) return "";
  const nums = indexes.map((i) => i + 1);
  const label = nums.length === 1 ? words.many.slice(0, -1) : words.many;
  if (nums.length > 6) return `in ${label} ${nums.slice(0, 5).join(", ")} +${nums.length - 5} more`;
  return `in ${label} ${nums.join(", ")}`;
}

export function howNote(text) {
  return el("p", { class: "how" }, text, " ", el("a", { href: "#/about", text: "More on the About page →" }));
}

export function panel({ title, source, how, testid, id }) {
  const hid = id || nextId("panel");
  const root = el(
    "section",
    { class: "panel", "data-source": source, "aria-labelledby": `${hid}-h`, testid },
    el("div", { class: "panel-head" }, el("h2", { id: `${hid}-h`, text: title }), badges(source)),
    how ? howNote(how) : null,
  );
  return root;
}

function labelWithTip(label, tipText, name) {
  return el("span", { class: "label-tip" }, label, tipText ? tip(name || label, tipText) : null);
}

function tile(value, label, tipText, name) {
  return el("div", { class: "stat" }, el("span", { class: "stat-value" }, value), el("span", { class: "stat-label" }, labelWithTip(label, tipText, name)));
}

function emptyNote(text) {
  return el("p", { class: "empty", text });
}

function dataTable({ caption, headers, rows, groupHeader, className = "" }) {
  const thead = el("thead");
  if (groupHeader) {
    thead.append(el("tr", {}, ...groupHeader.map((g) => el("th", { scope: "colgroup", colspan: g.span, class: g.cls || "" }, g.content))));
  }
  thead.append(el("tr", {}, ...headers.map((h) => el("th", { scope: "col", class: h.cls || "" }, h.content === undefined ? h : h.content))));
  const tbody = el("tbody");
  for (const row of rows) {
    tbody.append(el("tr", { "data-part": row.part }, ...row.cells.map((c, i) => {
      const isHead = i === 0 && row.header !== false;
      const cell = c && c.cell ? c : { cell: c };
      return el(isHead ? "th" : "td", { scope: isHead ? "row" : null, class: [cell.cls, typeof cell.cell === "number" ? "num" : ""].filter(Boolean).join(" ") || null }, cell.cell);
    })));
  }
  return el("table", { class: `data-table ${className}` }, el("caption", { class: "sr-only", text: caption }), thead, tbody);
}

function numbersDetails(table, open) {
  return el("details", { class: "numbers", open: open ? true : null }, el("summary", { text: "Show the numbers" }), el("div", { class: "table-scroll" }, table));
}

function chartFigure({ label, build, height, summary, table, testid }) {
  const fig = el("figure", { class: "chart", testid });
  const ok = chartAvailable();
  if (ok) {
    const canvas = el("canvas", { role: "img", "aria-label": label });
    fig.append(el("div", { class: "chart-box", style: `position:relative;height:${height}px` }, canvas));
    mountChart(canvas, build);
  } else {
    fig.append(el("p", { class: "notice", role: "status", text: "The chart could not load. The numbers are in the table below." }));
  }
  if (summary) fig.append(el("p", { class: "chart-summary", text: summary }));
  fig.append(numbersDetails(table, !ok));
  return fig;
}

function toneLegend() {
  return el(
    "ul",
    { class: "legend" },
    ...[["positive", "Positive (+0.05 or more)"], ["neutral", `Neutral (between ${MINUS}0.05 and +0.05)`], ["negative", `Negative (${MINUS}0.05 or less)`]].map(([k, text]) => {
      const t = toneInfo(k);
      return el("li", {}, el("span", { class: `tone-${t.cls} tone-glyph`, "aria-hidden": "true", text: t.glyph }), ` ${text}`);
    }),
  );
}

// ---- summary tiles -------------------------------------------------------------

export function summaryTiles(data) {
  const words = partWords(data.sections);
  const n = data.sections.length;
  const sent = data.nltk.sentiment;
  const row = el("div", { class: "stats" });
  row.append(
    tile(int(data.nltk.counts.n_words), "Words", "Every word counted, repeats included."),
    tile(int(data.nltk.counts.n_sentences), "Sentences", "Sentences found by NLTK's sentence splitter. Song lines count as sentences."),
    tile(int(n), words.one === "Part" ? "Parts" : `${words.one}s`, "The text is cut into parts so you can see how it changes."),
    tile(toneSpan(sent.compound_mean, sent.label), "Overall tone (−1 to +1)", "How positive or negative the words are, from −1 (very negative) to +1 (very positive), using the VADER word list. This is the average over sentences.", "overall tone"),
    tile(data.nltk.richness.overall.mattr === null ? "n/a" : data.nltk.richness.overall.mattr.toFixed(2), "Vocabulary variety", "Share of different words in every 50-word stretch, averaged. Higher means less repetition."),
  );
  return row;
}

// ---- (1) tone by part ------------------------------------------------------------

export function tonePanel(data) {
  const p = panel({
    title: "Tone by part",
    source: "nltk",
    how: "NLTK's VADER word list gives every sentence a tone score, and each bar is the average for one part.",
    testid: "section-sentiment-chart",
  });
  const words = partWords(data.sections);
  const secs = data.nltk.sentiment.sections;
  const rows = secs.map((s, i) => ({
    index: i,
    label: data.sections[i] ? data.sections[i].label : `${words.one} ${i + 1}`,
    compound: s.compound_mean,
    tone: s.label,
    sentences: s.n_sentences,
    pos: s.pos_share,
    neu: s.neu_share,
    neg: s.neg_share,
  }));
  const hi = rows.reduce((a, r) => (r.compound > a.compound ? r : a), rows[0]);
  const lo = rows.reduce((a, r) => (r.compound < a.compound ? r : a), rows[0]);
  const first = rows[0];
  const last = rows[rows.length - 1];
  const summary = rows.length === 1
    ? "This text has one part, so there is nothing to compare across parts."
    : `Tone by part: starts ${first.tone} (${signed(first.compound)} in ${first.label}), lowest in ${lo.label} (${signed(lo.compound)}, ${lo.tone}), highest in ${hi.label} (${signed(hi.compound)}, ${hi.tone}), ends ${last.tone} (${signed(last.compound)} in ${last.label}). ${rows.length} parts.${rows.length > 24 ? ` Every few ${words.one.toLowerCase()} numbers are shown on the axis; hover a bar or see the table for all ${rows.length}.` : ""}`;
  const table = dataTable({
    caption: "Tone by part",
    headers: [words.one, "Sentences", "Tone", "Positive %", "Neutral %", "Negative %"],
    rows: rows.map((r) => ({ cells: [r.label, int(r.sentences), toneText(r.compound, r.tone, true), pct(r.pos), pct(r.neu), pct(r.neg)] })),
  });
  p.append(
    toneLegend(),
    chartFigure({
      label: `Tone by part, bar chart from ${MINUS}1 to +1. ${rows.length} ${rows.length === 1 ? "part" : "parts"}. Details below.`,
      build: () => toneChartConfig({ rows, axisTitle: words.one }),
      height: window.matchMedia("(max-width: 640px)").matches ? 200 : 240,
      summary,
      table,
    }),
    sentenceMix(data),
  );
  return p;
}

function sentenceMix(data) {
  const sents = data.nltk.sentiment.sentences;
  const n = sents.length;
  const count = { positive: 0, neutral: 0, negative: 0 };
  for (const s of sents) count[s.label] += 1;
  const share = (k) => (n ? (count[k] / n) * 100 : 0);
  const bar = el("div", { class: "mix-bar", "aria-hidden": "true" },
    ...["positive", "neutral", "negative"].map((k) => el("span", { class: `mix mix-${toneInfo(k).cls}`, style: `width:${share(k)}%` })));
  const caption = `Positive ${Math.round(share("positive"))}% · Neutral ${Math.round(share("neutral"))}% · Negative ${Math.round(share("negative"))}% (of ${int(n)} sentences)`;
  return el("div", { class: "mix-wrap" }, el("h3", { text: "Sentence mix" }), bar, el("p", { class: "mix-caption", text: caption }));
}

// ---- (2) highlighted text -----------------------------------------------------------

export function sentenceTextPanel(data) {
  const p = panel({
    title: "The text, highlighted by tone",
    source: "nltk",
    how: "Each sentence is shaded and marked by its own tone score: ▲ positive, ● neutral, ▼ negative.",
    testid: "sentence-text",
  });
  const hl = el("input", { type: "checkbox", id: nextId("hl"), checked: true });
  const sc = el("input", { type: "checkbox", id: nextId("sc") });
  const body = el("div", { class: "reading hl-on" });
  hl.addEventListener("change", () => body.classList.toggle("hl-on", hl.checked));
  sc.addEventListener("change", () => body.classList.toggle("scores-on", sc.checked));
  p.append(
    toneLegend(),
    el("div", { class: "controls" },
      el("label", { class: "check", for: hl.id }, hl, " Highlight tone"),
      el("label", { class: "check", for: sc.id }, sc, " Show scores")),
    body,
  );
  const byIndex = new Map(data.nltk.sentiment.sentences.map((s) => [s.index, s]));
  const lyrics = data.kind === "lyrics";
  data.sections.forEach((sec, i) => {
    const h3 = el("h3", { text: sec.label, "data-part": i, tabindex: "-1" });
    const para = el("p", { class: lyrics ? "para lyrics" : "para" });
    let cursor = sec.char_start;
    for (const s of sec.sentences) {
      if (s.char_start > cursor) para.append(document.createTextNode(data.text.slice(cursor, s.char_start)));
      const score = byIndex.get(s.index);
      const compound = score ? score.compound : 0;
      const label = score ? score.label : toneLabel(compound);
      const t = toneInfo(label);
      para.append(el("span", {
        class: `sent sent-${t.cls}`,
        "data-label": label,
        "data-compound": compound,
        title: `${t.word} ${signed(compound)}`,
      },
      el("span", { class: "sent-mark", "aria-hidden": "true", text: t.glyph }),
      document.createTextNode(data.text.slice(s.char_start, s.char_end)),
      sr(` (${label}, ${signed(compound)})`),
      el("span", { class: "sent-score", "aria-hidden": "true", text: ` ${signed(compound)}` })));
      cursor = s.char_end;
    }
    if (cursor < sec.char_end) para.append(document.createTextNode(data.text.slice(cursor, sec.char_end)));
    body.append(h3, para);
  });
  return p;
}

// ---- (3) vocabulary variety ----------------------------------------------------------

export function varietyPanel(data) {
  const p = panel({
    title: "Vocabulary variety by part",
    source: "nltk",
    how: "For every 50-word stretch NLTK works out the share of different words, then averages the stretches, so short and long texts can be compared fairly.",
    testid: "section-richness-chart",
  });
  const words = partWords(data.sections);
  const overall = data.nltk.richness.overall.mattr;
  const rows = data.nltk.richness.sections.map((r, i) => ({
    index: i,
    label: data.sections[i] ? data.sections[i].label : `${words.one} ${i + 1}`,
    mattr: r.mattr,
    short: r.mattr !== null && r.mattr_window < 50,
    n_words: r.n_words,
    n_types: r.n_types,
    ttr: r.ttr,
    hapax: r.hapax_ratio,
  }));
  const valid = rows.filter((r) => r.mattr !== null);
  let summary;
  if (rows.length === 1) summary = `This text has one part, so there is nothing to compare across parts. The whole text scores ${overall === null ? "n/a" : overall.toFixed(2)}.`;
  else if (valid.length) {
    const min = valid.reduce((a, r) => (r.mattr < a.mattr ? r : a), valid[0]);
    const max = valid.reduce((a, r) => (r.mattr > a.mattr ? r : a), valid[0]);
    const k = rows.filter((r) => r.short).length;
    summary = `Vocabulary variety by part ranges from ${min.mattr.toFixed(2)} in ${min.label} to ${max.mattr.toFixed(2)} in ${max.label}; the whole text scores ${overall === null ? "n/a" : overall.toFixed(2)}.${k ? ` ${k} short ${k === 1 ? "part" : "parts"} (under 50 words) ${k === 1 ? "is" : "are"} measured differently.` : ""}`;
  } else summary = "There are no words to measure.";
  const f2 = (v) => (v === null || v === undefined ? "n/a" : v.toFixed(2));
  const table = dataTable({
    caption: "Vocabulary variety by part",
    headers: [words.one, "Words", "Different words", "Vocabulary variety", "Different-word ratio", "Words used once"],
    rows: rows.map((r) => ({ cells: [r.label, int(r.n_words), int(r.n_types), f2(r.mattr), f2(r.ttr), r.hapax === null ? "n/a" : pct(r.hapax)] })),
  });
  const legend = el("ul", { class: "legend" },
    el("li", {}, el("span", { class: "swatch swatch-bar", "aria-hidden": "true" }), " Each part"),
    rows.length > 1 ? el("li", {}, el("span", { class: "swatch swatch-dash", "aria-hidden": "true" }), ` Whole text ${f2(overall)}`) : null,
    rows.some((r) => r.short) ? el("li", {}, el("span", { class: "swatch swatch-hatch", "aria-hidden": "true" }), " Hatched = fewer than 50 words") : null);
  p.append(
    legend,
    chartFigure({
      label: `Vocabulary variety by part, bar chart from 0 to 1. ${rows.length} ${rows.length === 1 ? "part" : "parts"}. Details below.`,
      build: () => varietyChartConfig({ rows, overall, axisTitle: words.one }),
      height: window.matchMedia("(max-width: 640px)").matches ? 200 : 240,
      summary,
      table,
    }),
  );
  return p;
}

// ---- (4) distinct base words ---------------------------------------------------------------

export function lemmaPanel(data) {
  const p = panel({
    title: "Distinct base words",
    source: "nltk+spacy",
    how: "spaCy reduces each word to its base form (run, ran, running become run) and NLTK counts how many different ones remain.",
    testid: "lemma-richness",
  });
  const l = data.nltk.lemma_richness;
  if (!l) return p; // only called for built texts, which always have it
  p.append(
    el("div", { class: "stats" },
      tile(int(l.n_lemma_types), "Distinct base words", "Different words after grouping forms like run, ran and running."),
      tile(int(l.n_lemmas), "Words counted (base forms)", "Words after each is reduced to its base form."),
      tile(l.mattr === null ? "n/a" : l.mattr.toFixed(2), "Vocabulary variety (base words)", "Share of different words in every 50-word stretch, averaged, using base forms.")),
    el("p", { text: `Counting 'run', 'ran' and 'running' as one word, this text uses ${int(l.n_lemma_types)} different base words, compared with ${int(data.nltk.counts.n_types)} different word forms.` }),
  );
  return p;
}

// ---- (5) top words -----------------------------------------------------------------------

export function topWordsPanel(data) {
  const p = panel({
    title: "Most-used words",
    source: "nltk",
    how: "NLTK counts every word and leaves out little words like 'the' and 'of'.",
    testid: "top-words",
  });
  const all = data.nltk.top_words;
  if (!all.length) {
    p.append(emptyNote("No words left after removing little words like 'the' and 'of'."));
    return p;
  }
  const top = all.slice(0, 15);
  const summary = `Most-used words: ${all.slice(0, 3).map((w, i) => (i === 0 ? `${w.word} (${w.count} ${w.count === 1 ? "time" : "times"})` : `${w.word} (${w.count})`)).join(", ")}${all.length > 3 ? `, and ${all.length - 3} more in the table` : ""}.`;
  const table = dataTable({
    caption: "Most-used words",
    headers: ["Rank", "Word", "Times used"],
    rows: all.map((w, i) => ({ cells: [String(i + 1), w.word, int(w.count)] })),
  });
  const fig = chartFigure({
    label: `Most-used words, horizontal bar chart. Top ${top.length} words. Details below.`,
    build: () => topWordsChartConfig(top),
    height: top.length * 26 + 56,
    summary,
    table,
  });
  fig.querySelector("summary").textContent = `All ${all.length} words (table)`;
  p.append(fig, el("p", { class: "muted small", text: "Common little words like 'the' and 'of' are left out." }));
  return p;
}

// ---- (6) collocations ----------------------------------------------------------------------

export function collocationsPanel(data) {
  const p = panel({
    title: "Word pairs",
    source: "nltk",
    how: "NLTK looks for two words that appear together more often than chance would explain.",
    testid: "collocations",
  });
  const list = data.nltk.collocations.slice(0, 10);
  if (!list.length) {
    p.append(emptyNote("No pair of words appears together at least twice, so there is nothing to show."));
    return p;
  }
  p.append(
    el("p", { class: "muted small" }, labelWithTip("Strength", "Higher means the two words are together more often than chance would explain.")),
    el("ol", { class: "ranked" }, ...list.map((c) =>
      el("li", {}, el("strong", { text: c.phrase }), el("span", { class: "count", text: ` ×${c.count}` }), el("span", { class: "muted small", text: ` strength ${c.score.toFixed(1)}` })))),
  );
  return p;
}

// ---- (7) entities ----------------------------------------------------------------------------

const TYPE_WORDS = {
  PERSON: "person", GPE: "country, city or state", LOC: "natural place", FAC: "building or site", NORP: "nationality or group", ORG: "organization",
};

export function entitiesPanel(data) {
  const p = panel({
    title: "People, places and groups",
    source: "spacy",
    how: "spaCy reads the text and picks out names it recognizes, plus a few we added by hand because the model misses them.",
  });
  const ents = data.spacy.entities;
  const words = partWords(data.sections);
  const cols = [
    ["people", "People", "Names of people, found automatically by spaCy. May contain mistakes.", "entities-people", "No people found in this text."],
    ["places", "Places", "Countries, cities, states, landmarks and buildings, found automatically by spaCy. May contain mistakes.", "entities-places", "No places found in this text."],
    ["groups", "Groups", "Nationalities, parties and organizations, found automatically by spaCy. May contain mistakes.", "entities-groups", "No groups found in this text."],
  ];
  if (!ents.people.length && !ents.places.length && !ents.groups.length) {
    p.append(emptyNote("spaCy found no people, places or groups. It only finds names it recognizes, so this can be empty or incomplete."));
  }
  const wrap = el("div", { class: "columns" });
  for (const [key, title, tipText, testid, emptyText] of cols) {
    const items = ents[key];
    const col = el("div", { class: "column", testid }, el("h3", {}, labelWithTip(title, tipText)));
    if (!items.length) col.append(emptyNote(emptyText));
    else {
      const ul = el("ul", { class: "chips" });
      const LIMIT = 12;
      items.forEach((e, i) => {
        const li = el("li", { class: i >= LIMIT ? "chip extra" : "chip", hidden: i >= LIMIT ? true : null },
          el("span", { class: "chip-name", text: e.text }),
          el("span", { class: "count", text: ` ×${e.count}` }),
          sr(` (${TYPE_WORDS[e.label] || e.label.toLowerCase()})`),
          e.source === "ruler" ? el("span", { class: "tag", text: "list" }) : null,
          el("span", { class: "muted small block", text: partList(e.sections, words) }));
        ul.append(li);
      });
      col.append(ul);
      if (items.length > LIMIT) col.append(toggleMore(ul, items.length, LIMIT));
    }
    wrap.append(col);
  }
  p.append(wrap, el("p", { class: "muted small", text: "Found automatically by spaCy, so there can be mistakes. Tag list means matched from our hand-made name list; no tag means found by spaCy's model." }));
  return p;
}

function toggleMore(listEl, total, limit) {
  const caption = el("p", { class: "muted small", text: `Show ${limit} of ${total}` });
  const btn = el("button", { type: "button", class: "btn btn-small", "aria-expanded": "false", text: `Show all ${total}` });
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Show fewer" : `Show all ${total}`;
    caption.textContent = open ? `Showing all ${total}` : `Show ${limit} of ${total}`;
    for (const li of listEl.children) {
      if (li.classList.contains("extra")) li.hidden = !open;
    }
  });
  return el("div", { class: "more" }, caption, btn);
}

// ---- (8) key phrases, (9) aspects ----------------------------------------------------------------

export function nounPhrasesPanel(data) {
  const p = panel({
    title: "Key phrases",
    source: "spacy",
    how: "spaCy finds noun phrases, such as 'fellow citizens', and counts how often each appears.",
    testid: "noun-phrases",
  });
  const words = partWords(data.sections);
  const items = data.spacy.noun_phrases;
  if (!items.length) {
    p.append(emptyNote("No key phrases found."));
    return p;
  }
  const ul = el("ol", { class: "ranked" });
  items.forEach((n, i) => ul.append(el("li", { class: i >= 10 ? "extra" : null, hidden: i >= 10 ? true : null },
    el("strong", { text: n.text }), el("span", { class: "count", text: ` ×${n.count}` }), el("span", { class: "muted small", text: ` ${partList(n.sections, words)}` }))));
  p.append(ul);
  if (items.length > 10) p.append(toggleMore(ul, items.length, 10));
  return p;
}

export function aspectsPanel(data) {
  const p = panel({
    title: "Things and how they're described",
    source: "spacy",
    how: "spaCy links a thing to the describing words used with it, such as 'amazing grace'.",
    testid: "aspects",
  });
  const words = partWords(data.sections);
  const items = data.spacy.aspects;
  if (!items.length) {
    p.append(emptyNote("No describing words were found next to a thing."));
    return p;
  }
  const ul = el("ul", { class: "ranked" });
  items.forEach((a, i) => ul.append(el("li", { class: i >= 8 ? "extra" : null, hidden: i >= 8 ? true : null },
    el("strong", { text: a.phrase }), el("span", { class: "count", text: ` ×${a.count}` }),
    el("span", { class: "muted small block", text: `described as: ${a.modifiers.map((m) => `${m.word} ×${m.count}`).join(", ")}${a.sections.length ? ` · ${partList(a.sections, words)}` : ""}` }))));
  p.append(ul);
  if (items.length > 8) p.append(toggleMore(ul, items.length, 8));
  return p;
}

// ---- (10) parts table -------------------------------------------------------------------------------

export function partsPanel(data, rootForJump) {
  const live = !data.spacy;
  const p = panel({
    title: "Parts at a glance",
    source: live ? "nltk" : "nltk+spacy",
    how: live ? "One row per part, with the NLTK scores." : "One row per part, with the NLTK scores and the spaCy counts side by side.",
  });
  const words = partWords(data.sections);
  const sent = data.nltk.sentiment.sections;
  const rich = data.nltk.richness.sections;
  const top = data.nltk.section_top_words || [];
  const sp = data.spacy ? data.spacy.sections : null;
  const f2 = (v) => (v === null || v === undefined ? "n/a" : v.toFixed(2));
  const rows = data.sections.map((sec, i) => {
    const jump = el("button", { type: "button", class: "btn btn-small", "aria-label": `Jump to ${sec.label}`, text: sec.label });
    jump.addEventListener("click", () => {
      const target = (rootForJump || document).querySelector(`[data-testid="sentence-text"] h3[data-part="${i}"]`);
      if (target) { target.scrollIntoView({ block: "start" }); target.focus(); }
    });
    const topWords = (top[i] ? top[i].words : []).slice(0, 5).map((w) => w.word).join(", ");
    const cells = [{ cell: jump }, int(sent[i].n_sentences), int(rich[i].n_words), toneText(sent[i].compound_mean, sent[i].label, true), f2(rich[i].mattr)];
    if (sp) cells.push(String(sp[i].people), String(sp[i].places), String(sp[i].groups));
    cells.push(topWords || "none");
    return { cells, part: i };
  });
  const headers = [words.one, "Sentences", "Words", "Tone", "Variety"];
  const group = [{ span: 3, content: sr("Part details") }, { span: 2, content: badges("nltk") }];
  if (sp) { headers.push("People", "Places", "Groups"); group.push({ span: 3, content: badges("spacy") }); }
  headers.push("Most-used words");
  group.push({ span: 1, content: sr("Words by part") });
  const tableEl = dataTable({ caption: `Parts at a glance (${words.many})`, headers, rows, groupHeader: group, className: "parts-table" });
  p.append(el("div", { class: "table-scroll", role: "region", "aria-label": "Parts at a glance table, scrolls sideways on narrow screens", tabindex: "0" }, tableEl));
  return p;
}

// ---- (11) source, spaCy unavailable ---------------------------------------------------------------------

export function sourcePanel(data) {
  const s = data.source;
  const p = el("section", { class: "panel", "aria-labelledby": "source-h" }, el("h2", { id: "source-h", text: "Where this text comes from" }));
  if (!s) return p;
  p.append(el("p", { text: s.credit }), el("p", { class: "muted", text: `License: ${s.license}` }));
  if (s.note) p.append(el("p", { class: "muted", text: s.note }));
  if (s.url) p.append(el("p", {}, externalLink(s.url, "Original source")));
  return p;
}

export function spacyUnavailablePanel() {
  const p = panel({ title: "People, places, groups, phrases and base words", source: "spacy", testid: "spacy-unavailable" });
  p.append(
    el("p", { text: "spaCy runs only at build time, so people, places, noun phrases and base words aren't available for your own text." }),
    el("p", {}, "You can see them for every text in the ", el("a", { href: "#/", text: "Library" }), "."),
  );
  return p;
}

// ---- whole result ---------------------------------------------------------------------------------------------

export function renderResult(data, parent) {
  const live = !data.spacy;
  const list = [summaryTiles(data), tonePanel(data), sentenceTextPanel(data), varietyPanel(data)];
  if (!live) list.push(lemmaPanel(data));
  list.push(topWordsPanel(data), collocationsPanel(data));
  if (!live) list.push(entitiesPanel(data), nounPhrasesPanel(data), aspectsPanel(data));
  list.push(partsPanel(data, parent));
  if (live) list.push(spacyUnavailablePanel());
  else list.push(sourcePanel(data));
  append(parent, list);
  return parent;
}
