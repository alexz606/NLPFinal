---
name: json-data-contract
description: "The static JSON contract between the Python build and the frontend: index.json, reviews/<id>.json, eval.json, and the JSON Schema that validates them. Use when producing, consuming or changing generated data."
user-invocable: false
---

# Json data contract

- Files under `site/data/`: `index.json` (list of reviews: id, label, title, n_tokens, compound_mean), `reviews/<id>.json` (full analysis), `eval.json` (model accuracy), `schema/*.schema.json`.
- Schemas use JSON Schema draft 2020-12 (`"$schema": "https://json-schema.org/draft/2020-12/schema"`), list `required` keys, set `additionalProperties: false` on objects we own.
- The browser live mode returns the SAME shape as `reviews/<id>.json` minus spaCy fields, with `"spacy": null`.
- Any change to the contract: update the schema, the build, the frontend and the tests in one PR, and bump `schema_version`.
- Numbers rounded (3 dp for metrics, 4 dp for compound), keys sorted.

## Deeper reference
- [`knowledge/build-pipeline-engineer/json-schema-contract.md`](../../../knowledge/build-pipeline-engineer/json-schema-contract.md)

## Sources
- https://json-schema.org/learn/getting-started-step-by-step
- docs/04-netlify-deployment.md
