// Hash router and app shell. Views live in views/*.js; shared pieces in lib/*.js.
import { destroyAllCharts, rebuildAllCharts } from "./lib/charts.js";
import { el } from "./lib/dom.js";
import { loadBuildInfo } from "./lib/data.js";

const main = document.getElementById("main");
const SUFFIX = "Speech & Lyrics Analyzer";
const NAV = { library: "nav-library", analyze: "nav-analyze", about: "nav-about", resources: "nav-resources" };
let token = 0;
let firstRoute = true;

function parseRoute() {
  const hash = location.hash.replace(/^#/, "") || "/";
  const parts = hash.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "library" };
  if (parts[0] === "text" && parts.length === 2) {
    let id;
    try { id = decodeURIComponent(parts[1]); } catch (e) { return { name: "notfound" }; }
    return { name: "text", id };
  }
  if (parts.length === 1 && ["analyze", "about", "resources"].includes(parts[0])) return { name: parts[0] };
  return { name: "notfound" };
}

function markNav(name) {
  for (const [key, testid] of Object.entries(NAV)) {
    const a = document.querySelector(`[data-testid="${testid}"]`);
    if (!a) continue;
    const current = key === name || (key === "library" && name === "text");
    if (current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

async function route() {
  const my = ++token;
  const initial = firstRoute;
  firstRoute = false;
  const r = parseRoute();
  destroyAllCharts();
  main.replaceChildren();
  markNav(r.name);
  const ctx = {
    isCurrent: () => my === token,
    ready(h1, name) {
      if (my !== token) return;
      document.title = `${name} · ${SUFFIX}`;
      h1.setAttribute("tabindex", "-1");
      if (!initial) { h1.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    },
  };
  try {
    if (r.name === "library") await (await import("./views/library.js")).render(main, ctx);
    else if (r.name === "text") await (await import("./views/text.js")).render(main, ctx, r.id);
    else if (r.name === "analyze") await (await import("./views/analyze.js")).render(main, ctx);
    else if (r.name === "about") await (await import("./views/about.js")).render(main, ctx);
    else if (r.name === "resources") await (await import("./views/resources.js")).render(main, ctx);
    else (await import("./views/text.js")).notFound(main, ctx, "We couldn't find that page.");
  } catch (e) {
    console.error(e);
    if (my !== token) return;
    main.replaceChildren(el("div", { class: "error-box", role: "alert" }, el("p", {}, el("strong", { text: "Error: " }), "Something went wrong showing this page."), el("a", { href: "#/", text: "Go to the Library" })));
  }
}

window.addEventListener("hashchange", route);
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => rebuildAllCharts());

loadBuildInfo().then((b) => {
  const slot = document.getElementById("build-info");
  if (slot && b) slot.textContent = `Built with NLTK ${b.nltk} and spaCy ${b.spacy}.`;
}, () => {});

route();
