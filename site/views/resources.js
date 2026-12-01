import { el, clear, loadingBlock, errorBlock, externalLink } from "../lib/dom.js";
import { loadContent } from "../lib/data.js";

export async function render(main, ctx) {
  const h1 = el("h1", { text: "Resources", tabindex: "-1" });
  const body = el("div");
  main.append(h1, el("p", { text: "Everything this project used, and where to read more." }), body);
  ctx.ready(h1, "Resources");
  async function load() {
    clear(body).append(loadingBlock("Loading resources…"));
    let data;
    try {
      data = await loadContent("resources");
    } catch (e) {
      if (ctx.isCurrent()) clear(body).append(errorBlock("resources", load));
      return;
    }
    if (!ctx.isCurrent()) return;
    clear(body);
    const groups = (data && data.groups) || [];
    if (!groups.length) {
      body.append(el("p", { class: "empty", text: "No resources listed yet." }));
      return;
    }
    const list = el("div", { testid: "resources-list" });
    groups.forEach((g, i) => {
      const hid = `res-${i}`;
      list.append(el("section", { class: "panel", "aria-labelledby": hid },
        el("h2", { id: hid, text: g.title }),
        el("ul", { class: "res-list" }, g.links.map((l) =>
          el("li", {}, externalLink(l.url, l.label), l.note ? el("span", { class: "note", text: ` — ${l.note}` }) : null)))));
    });
    body.append(list);
  }
  await load();
}
