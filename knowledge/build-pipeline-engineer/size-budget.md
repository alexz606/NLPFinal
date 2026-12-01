# Size budget for generated data

| Artifact | Budget | Measured (first build, 2026-12-01) | Enforced by |
|---|---|---|---|
| `site/data/index.json` | ≤ 100 KB | 3.7 KB (13 rows) | `pipeline/build.py` (`BUDGET_INDEX`), `tests/test_site_data.py` |
| `site/data/texts/<id>.json` | ≤ 80 KB each | largest `speech-2009-obama.json` 68.6 KB; songs 9.5-13.4 KB | `build.py` (`BUDGET_TEXT`), tests |
| `site/data/` total | ≤ 5 MB | about 352 KB incl. `eval.json` (8.5 KB) | `build.py` (`BUDGET_TOTAL`), tests |
| `site/pyodide/nltk_data.zip` | ≤ 1 MB | about 191 KB (English-only `punkt_tab`) | `pipeline/bundle_pyodide.py` (`MAX_ZIP_BYTES`) |
| Pyodide + nltk from jsDelivr | not ours | several MB | affects first-load time only |

Long speeches are the ones closest to the per-text budget (sentences dominate). If a longer text is added, check the size report before raising a budget; raising one is a plan change.

## Techniques
- Store top-N lists, not full frequency tables (top words 25, section top words 5, collocations 10, entities 30 per group, noun phrases 25, aspects 20).
- Store each sentence's text once, inside its section.
- Compact JSON separators for data files.
- Netlify serves compressed responses to browsers that accept them, so the wire size is smaller than the disk size.

## Enforce
`build.py` prints a table of sizes and exits non-zero if any budget is exceeded, so the Netlify deploy fails instead of shipping a slow site.

## Sources
- https://docs.netlify.com/build/caching/caching-overview/
- https://developer.mozilla.org/en-US/docs/Web/Performance
- `pipeline/build.py`, `pipeline/bundle_pyodide.py`, `docs/plan.md` §3.5, §3.7
