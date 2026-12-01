---
name: spacy-dependency-parsing
description: "spaCy dependency parsing: dep_, head, children, subject-verb-object triples, adjectives describing nouns, displaCy rendering. Use when extracting syntax-based features or rendering parses."
user-invocable: false
---

# Spacy dependency parsing

- Token attributes: `.dep_`, `.head`, `.children`, `.lefts`, `.rights`, `.subtree`.
- Find verbs with subjects from below: iterate tokens with `dep_ == "nsubj"` and take `.head`. The spaCy docs call this the better direction.
- Review features: (subject, verb, object) triples (`nsubj` -> verb <- `dobj`); adjectives describing nouns (`amod` children of chunk roots, e.g. "brilliant performance"); the verb an entity attaches to (`ent.root.head.lemma_`).
- displaCy: `displacy.render(doc, style="dep"|"ent", page=False, minify=True)` returns HTML/SVG at build time, so no Python is needed at runtime.
- Optional feature: if this skill's owner is unavailable, ship without dependency features.

## Deeper reference
- [`knowledge/spacy-expert/dependency-parsing.md`](../../../knowledge/spacy-expert/dependency-parsing.md)
- [`knowledge/spacy-expert/displacy.md`](../../../knowledge/spacy-expert/displacy.md)

## Sources
- https://spacy.io/usage/linguistic-features#dependency-parse
- https://spacy.io/usage/visualizers
