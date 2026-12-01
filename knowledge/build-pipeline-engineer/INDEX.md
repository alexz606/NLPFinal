# Knowledge: build-pipeline-engineer (Piper)

Read this index first. Notes are condensed from the pip docs, the Python standard library docs, json-schema.org and the spaCy docs, with links.

| Note | Read when |
|---|---|
| [json-schema-contract.md](json-schema-contract.md) | **Always first.** The data files the build writes and the schema they follow |
| [deterministic-json.md](deterministic-json.md) | Writing JSON, rounding, seeds, reproducible output |
| [requirements-pip.md](requirements-pip.md) | Pinning dependencies, direct-URL wheels |
| [spacy-batch-processing.md](spacy-batch-processing.md) | Running spaCy over 2,000 reviews efficiently |
| [size-budget.md](size-budget.md) | Keeping `site/data/` small |

Pipeline shape:
```
pipeline/dataset.py      → load + seeded sample (dataset-curator)
pipeline/sections.py     → section rules (dataset-curator + nltk-expert)
pipeline/nltk_features.py→ NLTK features, browser-portable (nltk-expert)
pipeline/spacy_features.py→ spaCy features (spacy-expert)
pipeline/evaluate.py     → VADER accuracy (evaluation-docs-analyst)
pipeline/build.py        → orchestrates all, writes site/data (you)
```
