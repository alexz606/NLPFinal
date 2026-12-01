// Data fetching. Base URL defaults to "data/"; ?data=<relative path ending in /> overrides it.

function resolveBase() {
  const raw = new URLSearchParams(location.search).get("data");
  if (!raw || raw.includes(":") || raw.startsWith("/") || raw.includes("\\")) return "data/";
  return raw.endsWith("/") ? raw : `${raw}/`;
}

export const DATA_BASE = resolveBase();
const cache = new Map();

export async function fetchJson(url, { fresh = false } = {}) {
  if (!fresh && cache.has(url)) return cache.get(url);
  const promise = (async () => {
    const response = await fetch(url);
    if (!response.ok) {
      const err = new Error(`HTTP ${response.status} for ${url}`);
      err.status = response.status;
      throw err;
    }
    return response.json();
  })();
  cache.set(url, promise);
  try {
    return await promise;
  } catch (err) {
    cache.delete(url);
    throw err;
  }
}

export const loadIndex = () => fetchJson(`${DATA_BASE}index.json`);
export const loadText = (id) => fetchJson(`${DATA_BASE}texts/${encodeURIComponent(id)}.json`);
export const loadEval = () => fetchJson(`${DATA_BASE}eval.json`);
export const loadBuildInfo = () => fetchJson(`${DATA_BASE}build_info.json`);
export const loadContent = (name) => fetchJson(`content/${name}.json`);
