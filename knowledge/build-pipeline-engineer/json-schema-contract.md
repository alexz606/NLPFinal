# The JSON contract

## Files written by the build (`site/data/`)
| File | Content |
|---|---|
| `index.json` | `schema_version`, list of reviews: `id`, `label` (pos/neg), `title` (first ~8 words), `n_tokens`, `compound_mean`, `mattr50` |
| `reviews/<id>.json` | Full analysis of one review (below) |
| `eval.json` | VADER accuracy on `movie_reviews` and `sentence_polarity`, confusion matrices, dataset credits |
| `corpus_stats.json` | Corpus-level top words and collocations for pos vs neg |
| `build_info.json` | git SHA, versions (python, nltk, spacy, model), sample size, seed |
| `schema/*.schema.json` | The schemas below (served so the frontend and tests can use them) |

## `reviews/<id>.json` (schema_version 1)
```json
{
  "schema_version": 1,
  "id": "pos__cv000_29590", "label": "pos", "source": "movie_reviews",
  "stats": {"tokens": 0, "types": 0, "ttr": 0.0, "root_ttr": 0.0, "mattr50": 0.0,
            "hapax_ratio": 0.0, "lemma_types": 0, "sentences": 0},
  "sentiment": {"compound_mean": 0.0, "label": "positive|neutral|negative"},
  "sections": [
    {"index": 0, "label": "Part 1", "sentence_indexes": [0, 1, 2],
     "tokens": 0, "mattr50": 0.0, "compound_mean": 0.0}
  ],
  "sentences": [{"text": "...", "compound": 0.0, "section": 0}],
  "top_words": [["plot", 7]],
  "collocations": [["special", "effects"]],
  "spacy": {
    "entities": {"people": [{"text": "alan moore", "count": 2, "sections": [0]}],
                 "places": [], "groups": [], "works": []},
    "noun_chunks": [{"text": "special effect", "count": 3, "sections": [1, 2]}],
    "svo": [["film", "have", "plot"]],
    "described": [["brilliant", "performance"]]
  }
}
```
The browser's live analysis returns the same object with `"spacy": null` and `"source": "user"`.

## JSON Schema basics (json-schema.org › Getting started step-by-step)
- Declare the dialect: `"$schema": "https://json-schema.org/draft/2020-12/schema"`, and give each schema an `"$id"`.
- `"type"`, `"properties"`, `"required": [...]` (the guide's example adds `"required": ["productId", "productName", "price"]`).
- Number limits: `"minimum"`, `"exclusiveMinimum"`, `"maximum"` (e.g. compound: `minimum -1`, `maximum 1`).
- Arrays: `"items"`, `"minItems"`, `"uniqueItems"`.
- Our rule: `"additionalProperties": false` on every object we define, so typos fail validation.

## Validation
- Build: validate every file before writing (Python `jsonschema` in `requirements-dev.txt` for tests; in the build itself use a tiny hand-written check, or include `jsonschema` in `requirements.txt` if the team agrees).
- Tests: `tests/test_schema.py` validates all generated files and the browser fixture.

## Changing the contract
One PR updates: schema, `build.py`, the frontend renderers, the Pyodide `analyze()` output, the fixtures and tests. Bump `schema_version`. Notify frontend-engineer, pyodide-engineer and qa-test-engineer.

## Sources
- https://json-schema.org/learn/getting-started-step-by-step
- https://json-schema.org/draft/2020-12
- `docs/04-netlify-deployment.md` (original contract sketch)
