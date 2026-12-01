# Knowledge: build-pipeline-engineer (Piper)

Read this index first. Notes are condensed from the pip docs, the Python standard library docs, json-schema.org and the spaCy docs, with links.

| Note | Read when |
|---|---|
| [json-schema-contract.md](json-schema-contract.md) | **Always first.** The data files the build writes and the schema they follow |
| [deterministic-json.md](deterministic-json.md) | Writing JSON, rounding, seeds, reproducible output |
| [requirements-pip.md](requirements-pip.md) | Pinning dependencies, direct-URL wheels |
| [spacy-batch-processing.md](spacy-batch-processing.md) | Running spaCy over the library texts; order of work in `build.py` |
| [size-budget.md](size-budget.md) | Keeping `site/data/` small |

Pipeline shape:
```
pipeline/dataset.py         → library (13 texts) + seeded eval sample (dataset-curator)
pipeline/sections.py        → normalize, split(text, kind) (nltk-expert)
pipeline/nltk_features.py   → analyze, sentiment_only, lemma_richness; browser-portable (nltk-expert)
pipeline/spacy_features.py  → load_nlp, lemmas, extract(doc, sections) (spacy-expert)
pipeline/entity_patterns.jsonl → EntityRuler patterns (spacy-expert)
pipeline/build.py           → writes site/data/{index.json, texts/, build_info.json} (you)
pipeline/evaluate.py        → writes site/data/eval.json, separate command (evaluation-docs-analyst)
pipeline/bundle_pyodide.py  → site/pyodide/nltk_data.zip + site/py/pipeline/ (pyodide-engineer)
schema/*.schema.json, tests/fixtures/ → the contract (you)
```
