# Running spaCy over the dataset (spacy.io › Processing Pipelines)

```python
nlp = spacy.load("en_core_web_sm")
pairs = ((text, {"id": rid}) for rid, text in reviews)        # stream, don't build big lists
for doc, ctx in nlp.pipe(pairs, as_tuples=True, batch_size=64):
    results[ctx["id"]] = spacy_features.extract(doc)
```
- "Process the texts **as a stream** using `nlp.pipe` and buffer them in batches, instead of one-by-one. This is usually much more efficient."
- `as_tuples=True` carries the review id along with each doc.
- `nlp.pipe` returns a generator (index it only after `list(...)`).
- `n_process > 1` uses multiprocessing. It can help on 2,000 docs but makes memory use and log order less predictable; start with `n_process=1`.
- Don't keep `Doc` objects around; extract plain data immediately (Docs hold a lot of memory).

## Ordering of work in `build.py`
1. Load the dataset sample (sorted, seeded).
2. Sections from `sections.split()` (shared by NLTK and spaCy).
3. NLTK features per review (fast).
4. spaCy features via `nlp.pipe` (slowest step, ~1–3 min for 2,000 reviews on CPU at the measured 0.75 s per 3.6k words).
5. Merge: lemma-based richness = `nltk_features.lemma_richness(spacy_lemmas)`.
6. Validate, write JSON, print the size report.
7. Evaluation (`evaluate.py`) over the full `movie_reviews` and `sentence_polarity` sets (VADER only, ~1 min).

## Sources
- https://spacy.io/usage/processing-pipelines#processing
- https://spacy.io/api/language#pipe
