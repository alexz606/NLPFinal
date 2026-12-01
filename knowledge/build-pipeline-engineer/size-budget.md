# Size budget for generated data

| Artifact | Budget | Notes |
|---|---|---|
| `site/data/index.json` | ≤ 100 KB | ~200 entries × ~300 bytes |
| `site/data/reviews/<id>.json` | ≤ 60 KB each | sentences dominate (avg review ~790 words); optional displaCy HTML can be large, so cap it to one section |
| `site/data/` total | ≤ 15 MB | |
| `site/pyodide/nltk_data.zip` | ≤ 5 MB (verified 4.5 MB; English-only Punkt can cut it under 1 MB) | |
| Pyodide + nltk from jsDelivr | not ours | affects first-load time only |

## Techniques
- Store top-N lists (N ≤ 25), not full frequency tables.
- Store each sentence's text once, in `sentences`; sections reference sentence indexes.
- Compact JSON separators for data files.
- Netlify serves compressed responses to browsers that accept them, so the wire size is smaller than the disk size.

## Enforce
`build.py` prints a table of sizes and exits non-zero if any budget is exceeded, so the Netlify deploy fails instead of shipping a slow site.

## Sources
- https://docs.netlify.com/build/caching/caching-overview/
- https://developer.mozilla.org/en-US/docs/Web/Performance
