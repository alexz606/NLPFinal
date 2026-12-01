---
name: spacy-noun-chunks-lemmas
description: "spaCy noun chunks (base noun phrases) and lemmas, including filtering and normalizing them and handing lemmas to NLTK. Use when extracting noun phrases or lemma-based counts."
user-invocable: false
---

# Spacy noun chunks lemmas

- `doc.noun_chunks`: flat base noun phrases (a noun plus the words describing it). Needs the parser.
- Each chunk: `.text`, `.root.text`, `.root.dep_`, `.root.head.text`.
- Filter: drop chunks whose root is a pronoun (`chunk.root.pos_ == "PRON"`). Normalize: drop leading determiners, lowercase, lemmatize the root.
- Lemmas: `token.lemma_` (English uses the rule-based lemmatizer: `nlp.get_pipe("lemmatizer").mode == "rule"`).
- Hand lemmas to NLTK as a plain `list[str]` of lowercased alphabetic lemmas, so the NLTK module can compute lemma-based richness without importing spaCy.

## Deeper reference
- [`knowledge/spacy-expert/noun-chunks-lemmas.md`](../../../knowledge/spacy-expert/noun-chunks-lemmas.md)

## Sources
- https://spacy.io/usage/linguistic-features#noun-chunks
- https://spacy.io/usage/linguistic-features#lemmatization
