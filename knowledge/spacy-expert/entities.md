# Named entities in spaCy

## Access (spacy.io › Linguistic Features › Named Entities)
- `doc.ents` gives a sequence of `Span` objects. Each has `.text`, `.label_` (string) / `.label` (hash), `.start_char`, `.end_char`, `.root`.
- Token level: `token.ent_iob_` (`B` begin, `I` inside, `O` outside) and `token.ent_type_`.
- `spacy.explain("NORP")` gives a label's description.
- To fix entities manually, build `Span(doc, start, end, label="ORG")` and set `doc.ents = [...]` or use `doc.set_ents(...)`. A rule-based alternative is the EntityRuler (see entity-ruler.md).

## Label meanings (OntoNotes; from `spacy/glossary.py`)
| Label | Meaning | App group |
|---|---|---|
| PERSON | People, including fictional | People |
| NORP | Nationalities or religious or political groups | Groups |
| FAC | Buildings, airports, highways, bridges, etc. | Places |
| ORG | Companies, agencies, institutions, etc. | Groups |
| GPE | Countries, cities, states | Places |
| LOC | Non-GPE locations, mountain ranges, bodies of water | Places |
| PRODUCT | Objects, vehicles, foods, etc. | (not shown) |
| EVENT | Named hurricanes, battles, wars, sports events | (optional) |
| WORK_OF_ART | Titles of books, songs, etc. | (not shown) |
| LAW, LANGUAGE, DATE, TIME, PERCENT, MONEY, QUANTITY, ORDINAL, CARDINAL | ... | not shown |

## Accuracy per label (en_core_web_sm 3.8.0 meta.json)
| Label | P | R | F |
|---|---|---|---|
| PERSON | 0.857 | 0.903 | 0.880 |
| GPE | 0.914 | 0.895 | 0.904 |
| NORP | 0.903 | 0.902 | 0.903 |
| ORG | 0.790 | 0.819 | 0.805 |
| LOC | 0.736 | 0.611 | 0.668 |
| EVENT | 0.634 | 0.299 | 0.406 |
| WORK_OF_ART | 0.474 | 0.335 | 0.393 |
| FAC | 0.390 | 0.315 | 0.349 |

→ The app shows people (PERSON), places (GPE, LOC, FAC) and groups (NORP, ORG) only, with a "found automatically; may contain mistakes" note.

## Errors seen on our texts (first build)
- Inaugural speeches: salutations and generic nouns tagged ORG ("Fellow-Citizens", "Government", "Nation", "Hemisphere", "Presidential"), "Normandy"/"Khe Sahn" as PERSON, run-on GPEs ("North and South, East").
- Songs: "Pilgrim feet" as PERSON, "shield" as ORG.
- Fixes: EntityRuler patterns for names the model misses (see entity-ruler.md) and `ENTITY_BLOCKLIST` (normalized keys, each with a comment) in `spacy_features.py` for false positives, because the ruler can add but not delete.

## Lowercased reviews (verified on `movie_reviews`)
`movie_reviews` text is all lowercase. On the first 100 reviews spaCy still found 889 PERSON, 160 GPE, 121 NORP and 119 ORG mentions. On one review it found `alan moore`/PERSON and `michael jackson`/PERSON but tagged `campbell` as ORG and missed `batman` and `superman`.
Implications:
- Expect lower recall and more ORG/PERSON confusion than the meta.json scores (which come from cased text).
- The "Analyze your own" path doesn't run spaCy at all (browser).
- The cased speeches and songs are the entity showcase; the 4 sample reviews show the lowercase weakness (name fragments, possessives and surnames as ORG/GPE; evaluation-docs-analyst review).

## Aggregation rules for the JSON (as built, `docs/plan.md` §3.3)
- Key: lowercase, leading "the " removed. `text` = most frequent surface form, `label` = most frequent label, `count` = mentions, `sections` = indexes where `s.char_start <= ent.start_char < s.char_end`, `source` = `"ruler"` if `ent.ent_id_` is set else `"model"`.
- `entities = {people, places, groups}`, each capped at 30, sorted count desc then key asc.
- Drop: keys under 2 characters, keys without a letter, and anything in `ENTITY_BLOCKLIST`.
- Per-section counts in `spacy.sections` are mentions, not distinct entities.

## Sources
- https://spacy.io/usage/linguistic-features#named-entities
- https://spacy.io/api/annotation (label scheme), https://github.com/explosion/spaCy/blob/master/spacy/glossary.py
- https://spacy.io/models/en#en_core_web_sm (accuracy table; values above from the package meta.json)
