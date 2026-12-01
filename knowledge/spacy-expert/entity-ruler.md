# EntityRuler: rule-based entities (spacy.io › Rule-based matching › EntityRuler)

> "The `EntityRuler` is a component that lets you add named entities based on pattern dictionaries, which makes it easy to combine rule-based and statistical named entity recognition."

## Patterns
Dictionaries with `"label"` and `"pattern"`:
1. **Phrase pattern** (exact string): `{"label": "ORG", "pattern": "Apple"}`
2. **Token pattern** (one dict per token): `{"label": "GPE", "pattern": [{"LOWER": "san"}, {"LOWER": "francisco"}]}`

Optional `"id"` groups variants under one entity id (`ent.ent_id_`).

## Adding it
```python
nlp = spacy.load("en_core_web_sm")
ruler = nlp.add_pipe("entity_ruler", before="ner")   # or after="ner"
ruler.add_patterns([{"label": "PERSON", "pattern": [{"LOWER": "batman"}]}])
```
- **Before `ner`**: "the entity recognizer will respect the existing entity spans and adjust its predictions around it. This can significantly improve accuracy in some cases."
- **After `ner`**: the ruler only adds spans that don't overlap existing entities, unless `config={"overwrite_ents": True}`.
- Overlapping matches: the longest wins; if equally long, the first in the doc.
- Validate patterns: `nlp.add_pipe("entity_ruler", config={"validate": True})`.

## Pattern files
JSONL, one pattern per line. Ours: `pipeline/entity_patterns.jsonl` (21 patterns in the first build, case-sensitive `ORTH` token patterns, every one with an `"id"`), loaded in `load_nlp()` with `nlp.add_pipe("entity_ruler", before="ner", config={"validate": True})` then `ruler.from_disk(path)`.

## When to use it in this project
- Names and places the small model misses in our texts ("the United States", "America", "Americans" as NORP, "Columbia", ...). Keep only patterns you checked on our texts.
- **Pitfall (review B1):** a bare one-token pattern before `ner` blocks the model from extending the span. The bare `Union` pattern turned "Soviet Union" into "Soviet" + "Union" and overrode the model 140 times. Prefer multi-token patterns (e.g. `[{"LOWER":"the"},{"ORTH":"Union"}]`) and test the longer names that contain the token.
- Remove false positives with `ENTITY_BLOCKLIST` applied after NER (the ruler adds, it doesn't delete).
- `source: "ruler"` in the output comes from `ent.ent_id_`, so every pattern needs an `id`.

## Sources
- https://spacy.io/usage/rule-based-matching#entityruler
- https://spacy.io/api/entityruler
- https://github.com/explosion/spaCy/blob/master/website/docs/usage/rule-based-matching.mdx
