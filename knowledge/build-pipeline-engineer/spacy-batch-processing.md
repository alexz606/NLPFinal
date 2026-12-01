# Running spaCy over the library (spacy.io › Processing Pipelines)

```python
nlp = spacy_features.load_nlp()                       # model + EntityRuler before "ner"
results = [nltk_features.analyze(e["text"], e["kind"]) for e in library]
docs = list(nlp.pipe([r["text"] for r in results], batch_size=SPACY_BATCH_SIZE))   # 64
for entry, r, doc in zip(library, results, docs):
    r["nltk"]["lemma_richness"] = nltk_features.lemma_richness(spacy_features.lemmas(doc))
    spacy_block = spacy_features.extract(doc, r["sections"])
```
- Parse `r["text"]` (the normalized text from `analyze`), so spaCy char offsets match the sections.
- "Process the texts **as a stream** using `nlp.pipe` and buffer them in batches, instead of one-by-one. This is usually much more efficient."
- `nlp.pipe` returns a generator (index it only after `list(...)`). With 13 texts, holding the Docs is fine; for thousands, consume the generator per text.
- `as_tuples=True` can carry an id with each doc; `n_process > 1` uses multiprocessing (not needed here).

## Ordering of work in `build.py`
1. `dataset.load_library()` (13 texts in manifest order).
2. `nltk_features.analyze(text, kind)` per text (sections + NLTK block).
3. spaCy via `nlp.pipe` (the slowest step).
4. Merge: `lemma_richness`, `extract(doc, sections)`.
5. Validate with `jsonschema`, write `texts/<id>.json`, `index.json`, `build_info.json`, print the size report. With `--only ID`, rewrite just that text.
6. Evaluation is a **separate** command: `python -m pipeline.evaluate --out site/data/eval.json` (VADER only, about 8 s).

## Sources
- https://spacy.io/usage/processing-pipelines#processing
- https://spacy.io/api/language#pipe
- `pipeline/build.py`, `docs/plan.md` §3.5
