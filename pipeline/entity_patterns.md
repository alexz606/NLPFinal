# EntityRuler patterns: why each one exists

Patterns live in `entity_patterns.jsonl` and run before `ner`. They can add or
re-span entities but cannot delete them (deletions are `ENTITY_BLOCKLIST` in
`spacy_features.py`). Evidence: every ruler hit over the 58 NLTK inaugural
addresses plus our 13 texts, compared with the model alone (same span and label
after stripping "the"). Bare-token patterns that only repeated the model, or
that clipped longer names, were removed.

| id | Why kept: model alone vs ruler (our texts) |
|---|---|
| `united-states` | Model: "the Constitution of the United States" as LAW (15x), "the United States a Government" (2x), "the Government of the United States" ORG (2x). Ruler: "United States" GPE. 32 of 160 hits changed. |
| `god` | Model finds no entity at all on 128 of 136 hits. Ruler: PERSON (deliberate for hymns/speeches). |
| `the-lord` | Model: nothing (8 of 8). Ruler: "the Lord" PERSON. Needs the determiner so "Lord Nelson" is untouched (a bare `Lord` pattern gave `Lord` + `Nelson`). |
| `the-union` | Lincoln's "the Union": model gives nothing (89x) or ORG (33x). Needs "the" so "Soviet Union" / "European Union" are not split (a bare `Union` pattern produced `The Soviet` + `Union`). Misses "Federal Union"; accepted. |
| `khe-sahn` | Model: "Khe Sahn" PERSON (2009 Obama, source spelling). Ruler: GPE. The correct spelling "Khe Sanh" is not in the corpus, so that pattern was dropped. |
| `normandy` | Model: "Normandy" PERSON (2009 Obama). Ruler: GPE. |
| `reese-witherspoon` | Review cv001-18431 (lowercase): model gives `reese` NORP then `witherspoon`. Ruler: one PERSON. |

## Removed (evidence: changed hits / total)
`union` bare (144, split "Soviet Union"), `west` (4/12; clipped "the West Indies", "the Wild West"), `lord` bare (clips "Lord Nelson"), `america` (14/257; clipped "South America", "North and South America", "the year of America"), `american` (7/190; clipped "the American Revolution/Navy"), `americans` (3/99; clipped "African Americans"), `congress` (8/130; clipped "United States Congress"), `gettysburg` (1/3; clipped "the Gettysburg Address"), `americas`, `communists`, `concord`, `earth`, `senate`, `house-of-representatives`, `united-nations` (9/10 same), `united-states-of-america` (0 changed), `khe-sanh` (never fires).

## Non-ruler fixes (in code)
- `LABEL_OVERRIDES`: baldwin / campbell / reese single-token keys -> PERSON (model says GPE/ORG/NORP on lowercase reviews).
- `KEY_ALIASES`: GPE "States" merges into "United States".
- `ENTITY_BLOCKLIST`: critique, creepy, gore, bee, republican, west, north and south, plus earlier entries. `gore` also hides a real Al Gore (none in our texts). `republican` hides the party name too.
- Known model errors left alone: `ians holm` (typo in source), `jamie lee` (truncated "Jamie Lee Curtis").
