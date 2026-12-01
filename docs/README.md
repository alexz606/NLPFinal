# Research docs: Speech & Lyrics Analyzer (NLTK + spaCy on Netlify)

**Project:** a web app that reads **public-domain speeches or song lyrics** and shows:
- **vocabulary richness** by section,
- **sentiment** by section (an arc across the text),
- the **people, places and groups** mentioned, and
- the main **noun phrases**.

It must use **both NLTK and spaCy**, and it **must be deployed on Netlify**.

These docs give the agent team the background it needs before building. Research date: **2026-12-01**. Code snippets and numbers marked "verified" were run with `nltk 3.10.4`, `spacy 3.8.18`, `en_core_web_sm 3.8.0` and Python 3.13.

## Index

| # | Doc | What it answers |
|---|---|---|
| 1 | [01-nltk.md](01-nltk.md) | What NLTK does best here: tokenizing, stopwords, richness metrics (TTR/MATTR/hapax), frequency and collocations, VADER sentiment per sentence and section. Includes measured VADER accuracy. |
| 2 | [02-spacy.md](02-spacy.md) | What spaCy does best here: NER (people/places), noun chunks, lemmas, dependency parsing, displaCy. Includes quirks on historical text and why spaCy can't run in the browser. |
| 3 | [03-datasets.md](03-datasets.md) | The free public **review dataset** for evaluating sentiment (NLTK `movie_reviews` + `sentence_polarity`, with IMDB 50k as an option), and where to get **public-domain speeches and lyrics** legally. |
| 4 | [04-netlify-deployment.md](04-netlify-deployment.md) | Exactly what Netlify can and cannot run (build-time Python ✅, Functions = JS/TS/Go only ❌ Python, Edge = Deno, Pyodide = NLTK ✅ / spaCy ❌). Recommended architecture, `netlify.toml`, `requirements.txt`, and the JSON contract. |
| 5 | [expert-roster.md](expert-roster.md) | The 12 agents needed to design, build, test and deploy the app (including the required NLTK and spaCy experts, an orchestrator and a meta agent), and the skills each one needs and shares. |
| 6 | [agent-brains.md](agent-brains.md) | The 12 agents as Claude Code subagents: names, models, personalities and preloaded skills. See also `../CLAUDE.md` and `../knowledge/`. |

## Key decisions (TL;DR)

1. **Architecture: build-time NLP plus a static site.** Netlify runs `pip install` and our Python pipeline **during the build**. NLTK and spaCy analyze every text in `corpus/` and write JSON. The frontend (HTML/JS + Chart.js) is served from Netlify's CDN. There's no server at runtime, since Netlify Functions can't run Python.
2. **Optional live mode:** "Analyze your own text" runs **NLTK in the browser through Pyodide** (NLTK is pure Python). spaCy features in that mode are not available, because spaCy has no WebAssembly wheels. The UI says so.
3. **Division of labour:**
   - NLTK: sentences, tokens, stopwords, `FreqDist`, richness, collocations, VADER.
   - spaCy: lemmas, POS, NER, noun chunks, dependency triples.
   - Joint: lemma-based richness (spaCy lemmas counted with NLTK).
4. **Sentiment unit:** VADER scores **each sentence or lyric line**, then averages per **section** (paragraphs or N equal chunks for speeches; stanzas for lyrics, with the chorus detected). On `movie_reviews` this measured 0.679 accuracy, against 0.635 for whole-document scoring.
5. **Richness metric:** **MATTR (window 50)** per section, because plain TTR is biased by text length. Also show TTR, hapax ratio and lemma types for the whole text.
6. **Evaluation dataset:** NLTK `movie_reviews` (2,000 docs) and `sentence_polarity` (10,662 snippets). VADER baselines are 0.635/0.679 and 0.612. Show them in an "About the model" panel.
7. **Texts:** US-government speeches (NLTK `inaugural`, 60 addresses up to 2025; `state_union`), pre-1931 speeches from Gutenberg, and **only public-domain lyrics** (traditional, folk, hymns, anthems, US works published by 1930). Never modern copyrighted lyrics.
8. **Versions to pin:** `nltk==3.9.4` (updated: matches Pyodide; see `knowledge/nltk-expert/versions-and-pyodide-parity.md`), `spacy==3.8.18`, `en_core_web_sm 3.8.0` (wheel URL in `requirements.txt`), `PYTHON_VERSION=3.12`.

## Known gotchas for the build agents

- NLTK ≥ 3.9 needs **`punkt_tab`**, not `punkt`.
- NLTK 3.10's downloader **refuses proxied downloads** unless `NLTK_ALLOW_PROXIED_URLOPEN=1` is set. Our dev container needs this; Netlify normally doesn't.
- `runtime.txt` must hold just `3.12`, not `python-3.12.x`.
- spaCy's small model mislabels capitalized common nouns in old speeches (`Government/ORG`, `Executive/LOC`). Filter entities and/or add an `entity_ruler`.
- Lyrics have little punctuation, so split on **lines and stanzas**, not Punkt sentences.
- Keep `pipeline/nltk_features.py` free of spaCy imports so the same code can run in Pyodide.

## Suggested agent roles for the next phase

| Agent | Owns | Reads first |
|---|---|---|
| Corpus/data agent | `corpus/` texts, manifest, licensing notes | 03 |
| NLTK pipeline agent | `pipeline/nltk_features.py`, `sections.py`, `evaluate.py` | 01, 03 |
| spaCy pipeline agent | `pipeline/spacy_features.py`, entity filtering | 02 |
| Integration/build agent | `pipeline/build.py`, JSON contract, `netlify.toml`, `requirements.txt` | 04 |
| Frontend agent | `site/` UI, charts, optional Pyodide worker | 04 (JSON contract), 01 (metric definitions) |
| QA/report agent | Tests, VADER eval numbers, write-up of limitations | all |
