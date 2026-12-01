# The JSON contract

Authoritative shapes and examples: `docs/plan.md` §3-4. Schemas: `schema/{index,text,eval,build_info}.schema.json` (JSON Schema 2020-12). This note is the orientation map.

## Files under `site/data/` (generated, never committed)
| File | Written by | Content |
|---|---|---|
| `index.json` | `pipeline.build` | `schema_version`, `groups` (speeches, songs, reviews), `texts`: one row per text (`id, group, kind, title, author, year, label, n_words, n_sentences, n_sections, compound_mean, sentiment_label, mattr, n_entities`) |
| `texts/<id>.json` | `pipeline.build` | Full analysis of one library text (below) |
| `build_info.json` | `pipeline.build` | `schema_version, python, nltk, spacy, model, pyodide, chartjs, git_sha, n_texts` (no timestamp) |
| `eval.json` | `pipeline.evaluate` | VADER results on `movie_reviews` (sample + full) and `sentence_polarity`, confusion matrices, errors, dataset credits. `build.py` never touches it |

## `texts/<id>.json`
```
{schema_version: "1.0.0", id, group, kind, title, author, year, label,
 source: {license, credit, url, note},          # corpus.json source minus type/corpus/fileid/path
 text,                                           # sections.normalize()d text; all offsets index into it
 sections: [...],                                # sections.split(text, kind)
 nltk:  {nltk_version, counts, sentiment, richness, top_words, section_top_words, collocations, lemma_richness},
 spacy: {spacy_version, model, model_version, entities: {people, places, groups}, noun_phrases, aspects, sections}}
```
- Ids match `^[a-z0-9-]+$`: `speech-1961-kennedy`, `song-amazing-grace`, `review-pos-cv000-29590`. Kinds: `speech`, `lyrics`, `review`.
- `author`, `year`, `label`, `source.url`, `source.note` may be `null`.
- `nltk.lemma_richness` is `null` from `analyze`; the build fills it with `lemma_richness(spacy_features.lemmas(doc))`.

## Live result (browser)
Same shape, validated by the same `text.schema.json`: `id "live"`, `group "live"`, `title "Your text"`, `author/year/label/source null`, `nltk.lemma_richness null`, `"spacy": null`. Fixture: `tests/fixtures/live_fixture.json`.

## JSON Schema basics (json-schema.org › Getting started step-by-step)
- Declare the dialect: `"$schema": "https://json-schema.org/draft/2020-12/schema"`, and give each schema an `"$id"`.
- `"type"`, `"properties"`, `"required": [...]`; number limits `"minimum"`/`"maximum"` (compound: -1..1); arrays `"items"`, `"minItems"`.
- Our rule: `"additionalProperties": false` on every object we define, so typos fail validation. `schema_version` is the string `"1.0.0"`.

## Validation
- `build.py` validates every file with `jsonschema` (a runtime dependency in `requirements.txt`) and exits non-zero on failure.
- Tests: `tests/test_schema_fixtures.py` (fixtures valid; mutated copies rejected), `tests/test_site_data.py` (real output valid, budgets).

## Changing the contract
Update `docs/plan.md` first, then in one change: schema, fixtures, `build.py`, frontend panels, worker glue, tests. Bump `schema_version`. Notify frontend-engineer, pyodide-engineer, qa-test-engineer (and evaluation-docs-analyst for `eval.schema.json`), and ask the meta-agent to refresh notes.

## Sources
- https://json-schema.org/learn/getting-started-step-by-step
- https://json-schema.org/draft/2020-12
- `docs/plan.md` §3-4, `schema/`
