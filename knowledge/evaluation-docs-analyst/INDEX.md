# Knowledge: evaluation-docs-analyst (Evan)

Read this index first. Notes are condensed from the NLTK HOWTOs (metrics, sentiment), the VADER README, the LexicalRichness project docs and GitHub's docs on READMEs and citations, plus our verified measurements.

| Note | Read when |
|---|---|
| [vader-evaluation.md](vader-evaluation.md) | **Always first.** How to evaluate VADER here and the verified baselines |
| [metrics.md](metrics.md) | `nltk.metrics`: accuracy, precision, recall, F, confusion matrix |
| [lexical-richness.md](lexical-richness.md) | Definitions and references for vocabulary richness metrics |
| [readme-citation.md](readme-citation.md) | Writing the README, About panel, report and citations |

Your outputs (`docs/plan.md` §2): `pipeline/evaluate.py` + `tests/test_evaluate.py` (→ `site/data/eval.json`), `site/content/about.json`, `site/content/resources.json`, `docs/GUIDE.md`, `README.md` (a section headed exactly "Deploy to Netlify"), `docs/report.md`. Peer review of your work: `docs/reviews/dataset-curator-on-evaluation-docs-analyst.md`.
