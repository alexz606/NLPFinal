---
name: spacy-dependency-parsing
description: "spaCy dependency parsing: dep_, head, children, adjective-noun aspects, navigating the tree. Use when extracting syntax-based features such as the aspects panel."
user-invocable: false
---

# Spacy dependency parsing

- Token attributes: `.dep_`, `.head`, `.children`, `.lefts`, `.rights`, `.subtree`, `.conjuncts`.
- Find verbs with subjects from below: iterate tokens with `dep_ == "nsubj"` and take `.head`. The spaCy docs call this the better direction.
- Shipped feature, **aspects** (`spacy_features.extract`): noun chunks whose root is NOUN/PROPN with at least one `amod` adjective child (plus conjuncts, plus `acomp` of a copular verb whose `nsubj` is the root). `aspect` = compound children + root lemma, lowercase; `phrase` = most frequent modifier + aspect (e.g. "amazing grace"). Cap 20.
- Not shipped: subject-verb-object triples and displaCy output. Add them only through a plan change (schema + panels).
- en_core_web_sm: UAS 0.918, LAS 0.899 on cased news/web text; expect worse on poetry and lowercased reviews.

## Deeper reference
- [`knowledge/spacy-expert/dependency-parsing.md`](../../../knowledge/spacy-expert/dependency-parsing.md)
- [`knowledge/spacy-expert/displacy.md`](../../../knowledge/spacy-expert/displacy.md)

## Sources
- https://spacy.io/usage/linguistic-features#dependency-parse
- https://spacy.io/api/token
