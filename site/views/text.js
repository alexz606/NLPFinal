import { el, loadingBlock, errorBlock, clear, badge, sr } from "../lib/dom.js";
import { loadText } from "../lib/data.js";
import { renderResult, summaryTiles } from "../lib/panels.js";
import { cardTitle } from "./library.js";

export function notFound(main, ctx, message) {
  const h1 = el("h1", { text: "Page not found", tabindex: "-1" });
  main.append(el("div", { testid: "not-found" }, h1, el("p", {}, message, " ", el("a", { href: "#/", text: "Go to the Library." }))));
  ctx.ready(h1, "Page not found");
}

export async function render(main, ctx, id) {
  const holder = el("div");
  main.append(holder);
  async function load() {
    clear(holder).append(loadingBlock("Loading this text…"));
    let data;
    try {
      data = await loadText(id);
    } catch (e) {
      if (!ctx.isCurrent()) return;
      if (e.status === 404) {
        main.removeChild(holder);
        const msg = document.createElement("span");
        msg.textContent = `We don't have a text called "${id}".`;
        notFound(main, ctx, msg);
        return;
      }
      clear(holder).append(errorBlock("this text", load));
      return;
    }
    if (!ctx.isCurrent()) return;
    clear(holder);
    const isReview = data.group === "reviews";
    const { title, sub } = isReview ? cardTitle({ group: "reviews", title: data.title, id: data.id }) : { title: data.title, sub: [data.author, data.year].filter((v) => v !== null && v !== undefined).join(" · ") };
    const h1 = el("h1", { tabindex: "-1", testid: "text-title" }, title, isReview ? sr(` (${data.title})`) : null);
    holder.append(
      el("p", {}, el("a", { href: "#/", text: "← Back to Library" })),
      h1,
      sub ? el("p", { class: "muted", text: sub }) : null,
      el("p", { class: "legend-line" }, "Badges show which tool made each result: ", badge("nltk"), " counts and scores words; ", badge("spacy"), " finds people, places and phrases."),
    );
    const results = el("div", { class: "results" });
    holder.append(results);
    renderResult(data, results);
    ctx.ready(h1, title);
  }
  await load();
}
