# spaCy pipelines and the en_core_web_sm model

## Versions (pinned)
- `spacy==3.8.18` (MIT, Python >=3.10,<3.16)
- `en_core_web_sm` **3.8.0**, compatible with `spacy>=3.8.0,<3.9.0` (from its `meta.json`)

## Installing in production (spacy.io › Models › "Using trained pipelines in production")
> "spaCy's built-in `download` command is mostly intended as a convenient, interactive wrapper ... if you're downloading pipeline packages as part of an automated build process, this only adds an unnecessary layer of complexity. If you know which packages your application needs, you should be specifying them directly."

Pipeline packages are ordinary Python packages hosted on GitHub Releases, so pin the wheel URL in `requirements.txt`:
```text
spacy==3.8.18
en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
```
Netlify installs it with `pip install -r requirements.txt`. Installed size is about 15 MB (verified).

## What's in en_core_web_sm 3.8.0 (from its meta.json, verified)
- Active pipeline: `tok2vec, tagger, parser, attribute_ruler, lemmatizer, ner`. `senter` is included but disabled; sentence boundaries come from the parser.
- Training data: OntoNotes 5, ClearNLP constituent-to-dependency conversion, WordNet 3.0. License MIT.
- Reported accuracy: tokens 0.996 F · POS tag 0.973 · sentences F 0.907 · dependency UAS 0.918 / LAS 0.899 · **NER P 0.843, R 0.844, F 0.843**.
- NER labels (18): CARDINAL, DATE, EVENT, FAC, GPE, LANGUAGE, LAW, LOC, MONEY, NORP, ORDINAL, ORG, PERCENT, PERSON, PRODUCT, QUANTITY, TIME, WORK_OF_ART.

## Processing many texts (spacy.io › Processing Pipelines)
```python
nlp = spacy.load("en_core_web_sm")
docs = list(nlp.pipe(texts))            # instead of [nlp(t) for t in texts]
```
Tips from the docs:
- "Process the texts **as a stream** using `nlp.pipe` and buffer them in batches, instead of one-by-one."
- "Only apply the **pipeline components you need**" with `disable=[...]`.
- `nlp.pipe` returns a generator: `list(nlp.pipe(texts))[0]`, not `nlp.pipe(texts)[0]`.
- `as_tuples=True` passes context along: `nlp.pipe([(text, {"id": rid}), ...], as_tuples=True)` yields `(doc, context)`.

## Disable vs exclude
- **Disable**: loaded but not run; can be re-enabled with `nlp.enable_pipe`.
- **Exclude**: not loaded at all.
- "Disabling the parser will make spaCy load and run much faster", **but** we need it for noun chunks and dependencies, so keep it.

Measured speed: load + parse a 3.6k-word text took 0.75 s on CPU. The build parses only the 13 library texts (largest 2,385 words), so spaCy takes seconds; evaluation is VADER only and never runs spaCy.

## Sources
- https://spacy.io/usage/models (installation via pip, production)
- https://spacy.io/usage/processing-pipelines (processing text, disabling components)
- https://spacy.io/models/en#en_core_web_sm
- https://github.com/explosion/spacy-models/releases/tag/en_core_web_sm-3.8.0
- https://github.com/explosion/spaCy/blob/master/website/docs/usage/models.mdx
