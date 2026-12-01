---
name: json-data-contract
description: "The static JSON contract between the Python build and the frontend: site/data/index.json, texts/<id>.json, eval.json, build_info.json, the live result, and the JSON Schemas in schema/ that validate them. Use when producing, consuming or changing generated data."
user-invocable: false
---

# Json data contract

- Files under `site/data/`: `index.json` (groups + one row per text: id, group, kind, title, author, year, label, n_words, n_sentences, n_sections, compound_mean, sentiment_label, mattr, n_entities), `texts/<id>.json` (full analysis), `eval.json` (VADER evaluation, written by `pipeline.evaluate`), `build_info.json` (versions, git SHA, n_texts). Schemas: `schema/{index,text,eval,build_info}.schema.json`.
- `texts/<id>.json` = `schema_version, id, group, kind, title, author, year, label, source, text, sections, nltk, spacy`. `sections` comes from `sections.split`, `nltk` from `nltk_features.analyze` (+ `lemma_richness` filled by the build), `spacy` from `spacy_features.extract`. Exact shapes: `docs/plan.md` §3-4.
- Kinds: `speech`, `lyrics`, `review`. Groups: `speeches`, `songs`, `reviews`. Ids match `^[a-z0-9-]+$` (`speech-1961-kennedy`, `song-amazing-grace`, `review-pos-cv000-29590`).
- Live result (browser) = the same shape, validated by the same `text.schema.json`: `id "live"`, `group "live"`, `source null`, `nltk.lemma_richness null`, `"spacy": null`.
- JSON Schema draft 2020-12, `additionalProperties: false`, `schema_version` is the string `"1.0.0"`. `build.py` validates every file with `jsonschema` and exits non-zero on failure.
- Any contract change: update the schema, fixtures (`tests/fixtures/`), build, frontend panels, worker glue and tests together; bump `schema_version`; notify every consumer.
- Numbers: compound 4 dp, other metrics 3 dp; keys sorted; list order as specified in the plan.

## Deeper reference
- [`knowledge/build-pipeline-engineer/json-schema-contract.md`](../../../knowledge/build-pipeline-engineer/json-schema-contract.md)

## Sources
- https://json-schema.org/learn/getting-started-step-by-step
- docs/plan.md (sections 3-4)
