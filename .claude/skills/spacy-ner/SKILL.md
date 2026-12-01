---
name: spacy-ner
description: "spaCy named entity recognition for reviews: OntoNotes labels, grouping into people/places/groups, filtering false positives. Use when extracting or reviewing entities."
user-invocable: false
---

# Spacy ner

- `doc.ents` gives Spans with `.text`, `.label_`, `.start_char`, `.end_char`.
- App groups: people = `PERSON`; places = `GPE`, `LOC`, `FAC`; groups = `NORP`, `ORG`; works = `WORK_OF_ART` (movie titles, low accuracy).
- Model per-type F-scores: PERSON 0.88, GPE 0.90, NORP 0.90, ORG 0.81, LOC 0.67, FAC 0.35, WORK_OF_ART 0.39. Treat FAC and WORK_OF_ART as low confidence.
- `movie_reviews` is all lowercase; NER still finds many PERSONs (e.g. "alan moore") but misses or mislabels others ("campbell" -> ORG). Prefer cased text (IMDB or user input) for the entity showcase.
- Aggregate by normalized text (lowercase, strip "the"), count mentions, record which sections mention each one.
- Fix systematic errors with an `entity_ruler` (see the spacy-entity-ruler knowledge note), not with ad-hoc string hacks.

## Deeper reference
- [`knowledge/spacy-expert/entities.md`](../../../knowledge/spacy-expert/entities.md)
- [`knowledge/spacy-expert/entity-ruler.md`](../../../knowledge/spacy-expert/entity-ruler.md)

## Sources
- https://spacy.io/usage/linguistic-features#named-entities
- https://spacy.io/usage/rule-based-matching#entityruler
