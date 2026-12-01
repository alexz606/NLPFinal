# 04 — Netlify: what it can and cannot run, and the recommended architecture

**Constraint:** the app **must** be deployed on Netlify. This page records what Netlify actually supports (checked against docs.netlify.com on 2026-12-01) and picks an architecture that runs **both NLTK and spaCy for real**.

---

## 1. Capability matrix

| Netlify feature | Languages / runtime | Can it run NLTK? | Can it run spaCy? | Key limits |
|---|---|---|---|---|
| **Build step** (`netlify build`, runs on each deploy) | Ubuntu 24.04 image with **any official Python 3.x**, plus Node 24, Go, Deno, Bun, Java, Ruby… | ✅ Yes | ✅ **Yes** | Build timeout (default about 15 min on free plans; check your team's plan). Build minutes count against the plan quota. |
| **Netlify Functions** (serverless, AWS Lambda) | **JavaScript/TypeScript and Go only** (Go via the Lambda-compatible API). **No Python.** | ❌ | ❌ | Sync 60 s, background 15 min, scheduled 30 s. Memory 1024 MB. Payload 6 MB buffered / 20 MB streamed (background: 256 KB). |
| **Edge Functions** | Deno (TypeScript/JavaScript), with some WebAssembly | ❌ | ❌ | **50 ms CPU per request**, 512 MB memory, 20 MB compressed bundle |
| **Static hosting (CDN)** | Any static files: HTML/JS/CSS/JSON/WASM | Via **Pyodide in the browser** ✅ (NLTK is pure Python) | ❌ (no WASM wheels; see below) | No server compute. The browser downloads everything. |

### Evidence
- **Python at build time:** Netlify's *Available software at build time* page lists Python "Any [official Python version]", set via `PYTHON_VERSION` env var, `runtime.txt` (format `x.y` only, e.g. `3.12`, **not** Heroku's `python-3.12.1`), or `Pipfile`. *Manage dependencies* says that if `requirements.txt` is present, "Netlify will use [it] to install your dependencies by running `pip install`". Order of precedence: `runtime.txt` > `Pipfile` for version; `requirements.txt` > `Pipfile` for packages.
- **Functions have no Python:** the Functions overview only documents TypeScript/JavaScript; Go goes through the Lambda-compatible API. Netlify support on answers.netlify.com repeatedly confirms there is no Python runtime for Functions. A Function can't shell out to `python3` either: the community thread "spawn python3 ENOENT" shows the binary isn't present at runtime.
- **Edge:** "a secure runtime based on Deno… Using TypeScript and JavaScript". Limits page: 50 ms CPU/request, 512 MB, 20 MB bundle.

### Pyodide (Python in the browser via WebAssembly)
- **NLTK: works.** `nltk` is pure Python and is in Pyodide's built-in package list. It loads with `await pyodide.loadPackage("nltk")` or `micropip.install("nltk")`. NLTK *data* (punkt_tab, vader_lexicon, stopwords; a few MB) must be served as static files from our site and written to Pyodide's virtual filesystem, e.g. by fetching a zip and calling `pyodide.unpackArchive`.
- **spaCy: does not work** in standard Pyodide. spaCy, `thinc`, `blis`, `cymem`, `preshed` and `murmurhash` are compiled Cython/C packages. **We checked PyPI on 2026-12-01: none of them publish `pyemscripten` (Pyodide) wheels**, so `micropip.install("spacy")` fails. Pyodide's attempts to add spaCy (PRs #368, #734, #4108) were all closed. The `pyodide-recipes` repo now asks maintainers to publish their own wheels (PEP 783), and spaCy hasn't. The community `spacy-wasm` experiment is unmaintained. Building our own wheels with `pyodide build` is possible in theory but is a multi-day risk with no guarantee.
- Cost of Pyodide: about 10 MB core download plus a few seconds of first-load startup. That's fine for a demo, but it should be optional, not the main path.

### Things that are *not* allowed (by the "must be on Netlify" rule)
- Hosting a Flask/FastAPI backend on Render/Railway/Fly/HF Spaces and calling it from Netlify. The UI would be on Netlify, but the NLP wouldn't. Mention it in the report only as a "future work" option.
- Netlify's own docs don't offer persistent servers or containers for Python.

---

## 2. ✅ Recommended architecture: "Build-time NLP + static app + optional in-browser NLTK"

```
┌──────────────────────── Netlify BUILD (Ubuntu, Python 3.12) ────────────────────────┐
│ requirements.txt → pip install nltk spacy en_core_web_sm                            │
│ python -m nltk.downloader -d nltk_data punkt_tab stopwords vader_lexicon …          │
│ python pipeline/build.py                                                            │
│    for each text in corpus/ (public-domain speeches + lyrics):                      │
│      NLTK : sentences/lines, tokens, MATTR/TTR/hapax, FreqDist, collocations,       │
│             VADER per sentence → per section                                        │
│      spaCy: NER (people/places/groups), noun chunks, lemmas, POS, dep. triples      │
│      both : lemma-based richness (spaCy lemmas → NLTK FreqDist)                     │
│    → site/data/<id>.json, site/data/index.json, site/data/eval.json (VADER accuracy)│
│    → optional displaCy SVG/HTML snippets                                            │
│ (optional) zip NLTK data → site/pyodide/nltk_data.zip                               │
└─────────────────────────────────────────────────────────────────────────────────────┘
                                   │ publish = "site"
                                   ▼
┌──────────────────────── Netlify CDN (static) ───────────────────────────────────────┐
│ index.html + app.js (vanilla JS or Vite) + Chart.js                                 │
│  • Library view: pick a speech/song → loads data/<id>.json                          │
│  • Panels: richness by section (bar/line), sentiment arc (line, −1..1),             │
│    People / Places / Groups (chips with counts + sections), top noun phrases,       │
│    top words + collocations, highlighted text coloured by sentence sentiment        │
│  • "Analyze your own text" (optional): Pyodide + NLTK in a Web Worker              │
│     → tokens, richness, VADER by section LIVE; spaCy panels say                     │
│       "entities available for library texts (computed with spaCy at build)"         │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### Why this one
1. **Both libraries really run on Netlify**, inside Netlify's build. That satisfies "must be deployed on Netlify" and "uses BOTH NLTK and spaCy" without breaking any rule.
2. **Free and fast at runtime:** pure static JSON from the CDN, with no cold starts, function quotas or timeouts.
3. **Reproducible:** every `git push` triggers a build that recomputes all analyses. Adding a text means adding a `.txt` file plus a manifest entry.
4. **Live interactivity is still possible** for the NLTK half via Pyodide. This is a stretch goal and is clearly labelled.

### Alternatives considered (rejected)
| Option | Verdict |
|---|---|
| Python in Netlify Functions | ❌ Impossible: no Python runtime |
| Port the NLP to JS (wink-nlp, compromise) in Functions | ❌ Defeats the purpose: no NLTK/spaCy |
| Pyodide for *both* libraries | ❌ spaCy has no WASM wheels; building them is high risk |
| Separate Python API host | ❌ Violates the Netlify-only constraint |
| Pre-compute in GitHub Actions and commit JSON | ⚠️ Works, but the NLP then isn't "on Netlify". Keep the build on Netlify. Running the pipeline locally/in CI as a test is fine. |

---

## 3. Concrete configuration (starting point for the build agents)

**Repo layout**
```
corpus/            # *.txt public-domain texts + corpus.json manifest
pipeline/          # build.py, nltk_features.py, spacy_features.py, sections.py, evaluate.py
site/              # index.html, app.js, styles.css  (data/ generated at build, gitignored)
requirements.txt
runtime.txt        # "3.12"  (no newline, no "python-" prefix)
netlify.toml
docs/
```

**`requirements.txt`**
```text
nltk==3.9.4   # = Pyodide 314.0.8's built-in nltk (3.10.x fails in Pyodide)
spacy==3.8.18
en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
```

**`netlify.toml`**
```toml
[build]
  publish = "site"
  command = """
    python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon inaugural movie_reviews sentence_polarity && \
    NLTK_DATA=./nltk_data python pipeline/build.py --out site/data
  """

[build.environment]
  PYTHON_VERSION = "3.12"
  # NLTK 3.10 refuses downloads through proxies; only needed if the build runs behind one:
  # NLTK_ALLOW_PROXIED_URLOPEN = "1"

[[headers]]
  for = "/data/*"
  [headers.values]
    Cache-Control = "public, max-age=3600"
```

**Build budget (measured locally):** pip install of nltk + spacy + model takes about 1–2 min. NLTK data is about 32 MB (drop `movie_reviews`/`sentence_polarity` from the deploy if size matters; it's only needed during the build). spaCy parsing runs at about 0.75 s for a 3.6k-word speech, so a corpus of ~20 texts is well under a minute. The total fits comfortably within Netlify's build timeout. Netlify caches pip downloads between builds.

**Pin Python to 3.12 (or 3.13).** spaCy 3.8.x requires < 3.16 and has wheels for current CPython. Avoid "latest" so a new Python release doesn't break the build.

**JSON contract (per text)** for frontend/backend agents to agree on:
```json
{
  "id": "1861-lincoln", "title": "First Inaugural Address", "author": "Abraham Lincoln",
  "year": 1861, "type": "speech",
  "stats": {"tokens": 3625, "types": 1002, "ttr": 0.276, "mattr50": 0.0, "hapax_ratio": 0.0,
            "lemma_types": 0, "sentences": 135},
  "sections": [
    {"index": 0, "label": "Section 1", "text_span": [0, 1234], "tokens": 0, "mattr50": 0.0,
     "sentiment": {"compound_mean": 0.228, "pos": 0.0, "neu": 0.0, "neg": 0.0},
     "sentences": [{"text": "...", "compound": 0.0}]}
  ],
  "entities": {"people": [{"text": "...", "count": 0, "sections": [0, 2]}],
               "places": [], "groups": []},
  "noun_chunks": [{"text": "the united states", "count": 0}],
  "top_words": [["constitution", 24]],
  "collocations": [["united", "states"]],
  "svo": [["we", "shall", "defend"]]
}
```

### Optional Pyodide "Analyze your own text"
> **Updated 2026-12-01 (verified in real Pyodide):** Pyodide 314 requires a **module** worker (classic `importScripts` workers are no longer supported), and its built-in nltk is **3.9.4**, so the build pins `nltk==3.9.4` too. Full, tested version: `knowledge/pyodide-engineer/web-worker.md`.
```js
// site/worker.mjs — created with: new Worker("/worker.mjs", { type: "module" })
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";
const py = await loadPyodide();
await py.loadPackage("nltk");                                   // nltk 3.9.4 + regex
const zip = await (await fetch("/pyodide/nltk_data.zip")).arrayBuffer();
py.unpackArchive(zip, "zip", { extractDir: "/home/pyodide" });  // zip contains nltk_data/...
py.runPython(`import nltk; nltk.data.path.insert(0, "/home/pyodide/nltk_data")`);
// then write pipeline/nltk_features.py into py.FS and import it, so the same code runs in the build and in the browser
```
Design `pipeline/nltk_features.py` to **import only NLTK and the standard library** so the same file runs in both places. Keep spaCy code in a separate module.

## Sources
- Netlify: available software at build time: https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
- Netlify: manage dependencies (Python): https://docs.netlify.com/build/configure-builds/manage-dependencies/
- Netlify blog: configurable Python versions: https://www.netlify.com/blog/announcing-configurable-python-versions-in-netlify-builds
- Netlify Functions overview / get started: https://docs.netlify.com/build/functions/overview/ · https://docs.netlify.com/build/functions/get-started/
- Netlify Functions configuration (timeouts, memory, payloads): https://docs.netlify.com/build/functions/configuration/
- Netlify Edge Functions overview / limits: https://docs.netlify.com/build/edge-functions/overview/ · https://docs.netlify.com/build/edge-functions/limits/
- Netlify forum, no Python Functions: https://answers.netlify.com/t/python-lambda-functions/3423 · https://answers.netlify.com/t/spawn-python3-enoent-when-running-a-python-script-in-nextjs-api/91823
- Netlify forum, runtime.txt format: https://answers.netlify.com/t/cannot-change-flask-application-python-version-with-runtime-txt/1465
- Pyodide packages: https://pyodide.org/en/stable/usage/packages-in-pyodide.html · loading packages: https://pyodide.org/en/stable/usage/loading-packages.html
- pyodide-recipes (PEP 783 note): https://github.com/pyodide/pyodide-recipes
- Pyodide spaCy PRs/issues: https://github.com/pyodide/pyodide/issues?q=spacy
- spacy-wasm experiment: https://github.com/SyedAhkam/spacy-wasm
