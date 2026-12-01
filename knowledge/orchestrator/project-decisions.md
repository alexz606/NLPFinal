# Project decisions and verified facts

## Decisions by the project lead
1. **Everything runs on Netlify.** No outside servers, APIs or hosting.
2. **Architecture:** NLTK and spaCy run over the review dataset in the **Netlify build** and save static JSON. The browser shows it.
3. **"Analyze your own review":** NLTK runs **live in the browser with Pyodide**. spaCy features are not available there.
4. The team has 12 agents (`docs/expert-roster.md`), including the required NLTK and spaCy experts, an orchestrator and a meta agent.

## Technical decisions made from verified evidence (2026-12-01)
| Decision | Evidence |
|---|---|
| Pin **nltk==3.9.4** in the build | Pyodide 314.0.8 ships nltk 3.9.4; nltk 3.10.4 fails in Pyodide (`os.geteuid` missing). VADER output is identical across versions |
| Pyodide **314.0.8** from jsDelivr, `.../pyodide/v314.0.8/full/pyodide.mjs` | Verified load + nltk + VADER in ~3.7 s |
| **Module** Web Worker | Pyodide 314 dropped classic workers (`pyodide.asm.mjs`) |
| `spacy==3.8.18` + `en_core_web_sm` 3.8.0 by wheel URL | spaCy docs: pin pipeline packages directly in production |
| Python 3.12 via `PYTHON_VERSION` | Netlify supports any official Python in the build |
| Datasets: `movie_reviews` (display + eval) and `sentence_polarity` (eval), both CC BY 4.0 | NLTK data index |
| VADER per sentence, averaged per section | 0.680 vs 0.635 accuracy (line-mean vs whole document) |
| Richness headline metric: MATTR (window 50) | length-robust |
| Chart.js 4.6.1 pinned | newest release that's at least two weeks old |

## Known risks to plan around
- `movie_reviews` is lowercased and pre-tokenized: weaker NER, odd display spacing (detokenize for display).
- First live analysis downloads several MB (Pyodide + nltk + data).
- Netlify build time: spaCy over 2,000 reviews takes minutes. The display sample (e.g. 200 reviews) keeps it small; evaluation runs VADER only.

## Superseded parts of earlier docs
`docs/01`–`04` were written for speeches/lyrics with nltk 3.10.4 and a classic-worker snippet. Where they conflict with this file or `CLAUDE.md`, **this file wins**.
