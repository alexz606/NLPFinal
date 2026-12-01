---
name: spacy-ner
description: "spaCy named entity recognition for speeches, songs and reviews: OntoNotes labels, grouping into people/places/groups, EntityRuler patterns and a blocklist for false positives. Use when extracting or reviewing entities."
user-invocable: false
---

# Spacy ner

- `doc.ents` gives Spans with `.text`, `.label_`, `.start_char`, `.end_char`, `.ent_id_`.
- App groups: people = `PERSON`; places = `GPE`, `LOC`, `FAC`; groups = `NORP`, `ORG`. Nothing else is shown (no works/titles).
- Aggregate by key (lowercase, leading "the " removed): `text` = most frequent surface form, `label` = most frequent label, `count` = mentions, `sections` = indexes; `source` = `"ruler"` if `ent.ent_id_` is set, else `"model"`. Cap 30 per group; sort count desc, then key asc.
- `load_nlp()` adds an `entity_ruler` **before** `ner` with patterns from `pipeline/entity_patterns.jsonl` (each has an `id`; keep only patterns checked on our texts). The ruler can't delete: false positives go in `ENTITY_BLOCKLIST` in `spacy_features.py`.
- Known small-model errors on our texts: salutations and generic nouns as ORG ("Fellow-Citizens", "Government", "Nation"), odd PERSONs in lyrics ("Pilgrim feet"); in lowercased reviews, name fragments and possessives.
- Bare one-token patterns before `ner` can split longer names (a bare `Union` pattern turned "Soviet Union" into "Soviet" + "Union"): prefer multi-token patterns and test the longer names.
- Model per-type F: PERSON 0.88, GPE 0.90, NORP 0.90, ORG 0.81, LOC 0.67, FAC 0.35. Label entity panels "found automatically; may contain mistakes".

## Deeper reference
- [`knowledge/spacy-expert/entities.md`](../../../knowledge/spacy-expert/entities.md)
- [`knowledge/spacy-expert/entity-ruler.md`](../../../knowledge/spacy-expert/entity-ruler.md)

## Sources
- https://spacy.io/usage/linguistic-features#named-entities
- https://spacy.io/usage/rule-based-matching#entityruler
