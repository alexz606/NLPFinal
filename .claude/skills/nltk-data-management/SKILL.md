---
name: nltk-data-management
description: "Downloading, locating and shipping NLTK data packages (punkt_tab, stopwords, vader_lexicon, movie_reviews, sentence_polarity, inaugural) for the Netlify build and the Pyodide bundle. Use when setting NLTK_DATA, writing download commands or building nltk_data.zip."
user-invocable: false
---

# Nltk data management

- Build download: `python -m nltk.downloader -e -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural`. It exits 0 even if a package fails, so follow it with a `nltk.data.find(...)` guard.
- Point NLTK at it: `export NLTK_DATA=$PWD/nltk_data` (the default search path does not include `./nltk_data`), or `nltk.data.path.insert(0, path)`.
- Browser bundle: `python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site` writes `site/pyodide/nltk_data.zip` with ONLY `tokenizers/punkt_tab/english/**`, `corpora/stopwords/english`, `sentiment/vader_lexicon.zip`: about **191 KB**, deterministic, budget 1 MB. Never ship the corpora (`movie_reviews`, `sentence_polarity`, `inaugural`) to the browser.
- NLTK 3.10.x only: the downloader refuses proxied fetches unless `NLTK_ALLOW_PROXIED_URLOPEN=1`. Our pinned 3.9.4 does not have this check.
- Do not commit `nltk_data/` or the zip; in this sandbox never run `nltk.download`.

## Deeper reference
- [`knowledge/nltk-expert/data-downloads.md`](../../../knowledge/nltk-expert/data-downloads.md)
- [`knowledge/pyodide-engineer/filesystem-nltk-data.md`](../../../knowledge/pyodide-engineer/filesystem-nltk-data.md)

## Sources
- https://www.nltk.org/data.html
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
