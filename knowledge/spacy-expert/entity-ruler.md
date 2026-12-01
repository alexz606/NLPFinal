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
JSONL, one pattern per line, loaded with `ruler.from_disk("pipeline/patterns/entity_ruler.jsonl")` and saved with `ruler.to_disk(...)`.

## When to use it in this project
- Lowercase `movie_reviews`: token patterns with `LOWER` match regardless of case. Good for frequent characters or actors the model misses (e.g. superheroes as PERSON/WORK_OF_ART).
- Remove false positives with a blocklist applied after NER (the ruler adds, it doesn't delete).
- Keep the pattern list short and justified (each line has a reason in a comment file). Measure the effect on a hand-labelled sample of 30 reviews before and after.

## Sources
- https://spacy.io/usage/rule-based-matching#entityruler
- https://spacy.io/api/entityruler
- https://github.com/explosion/spaCy/blob/master/website/docs/usage/rule-based-matching.mdx
