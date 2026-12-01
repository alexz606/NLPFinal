---
name: spacy-pipeline-models
description: "spaCy 3.8 pipelines and the en_core_web_sm 3.8.0 model: installing by wheel URL, nlp.pipe batching, disabling components. Use when loading spaCy, writing requirements for it or processing many texts."
user-invocable: false
---

# Spacy pipeline models

- Pin `spacy==3.8.18` and the model wheel in `requirements.txt`:
  `en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl`. spaCy docs say pipeline packages are normal Python packages and should be pinned directly in production rather than via `spacy download`.
- Model facts (from its meta.json): pipeline `tok2vec, tagger, parser, attribute_ruler, lemmatizer, ner` (`senter` present but disabled); trained on OntoNotes 5; NER F 0.843; dependency LAS 0.899; MIT.
- Load once with `spacy_features.load_nlp()` (model + EntityRuler before `ner`). Batch: `nlp.pipe(texts, batch_size=SPACY_BATCH_SIZE)` (64 in `build.py`); `nlp.pipe` returns a generator.
- Speed: `disable=[...]` components you don't need for a pass. Keep the parser enabled (noun chunks need it).
- spaCy runs only at build time; it has no Pyodide/WebAssembly wheels.

## Deeper reference
- [`knowledge/spacy-expert/pipelines-and-models.md`](../../../knowledge/spacy-expert/pipelines-and-models.md)

## Sources
- https://spacy.io/usage/models
- https://spacy.io/usage/processing-pipelines
- https://spacy.io/models/en
