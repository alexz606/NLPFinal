---
name: nltk-data-management
description: "Downloading, locating and shipping NLTK data packages (punkt_tab, stopwords, vader_lexicon, movie_reviews, sentence_polarity) for the Netlify build and the Pyodide bundle. Use when setting NLTK_DATA, writing download commands or building nltk_data.zip."
user-invocable: false
---

# Nltk data management

- Build command: `python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity`.
- Point NLTK at it: `NLTK_DATA=./nltk_data` env var, or `nltk.data.path.insert(0, path)`.
- Browser bundle `site/pyodide/nltk_data.zip` holds ONLY `tokenizers/punkt_tab`, `corpora/stopwords`, `sentiment/vader_lexicon` (~4.5 MB). Never ship the review corpora to the browser.
- NLTK 3.10.x only: the downloader refuses proxied fetches unless `NLTK_ALLOW_PROXIED_URLOPEN=1`. Our pinned 3.9.4 does not have this check.
- Do not commit `nltk_data/` to git; it is produced by the build.

## Deeper reference
- [`knowledge/nltk-expert/data-downloads.md`](../../../knowledge/nltk-expert/data-downloads.md)
- [`knowledge/pyodide-engineer/filesystem-nltk-data.md`](../../../knowledge/pyodide-engineer/filesystem-nltk-data.md)

## Sources
- https://www.nltk.org/data.html
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
