---
name: spacy-noun-chunks-lemmas
description: "spaCy noun chunks (base noun phrases) and lemmas, including filtering and normalizing them and handing lemmas to NLTK. Use when extracting noun phrases or lemma-based counts."
user-invocable: false
---

# Spacy noun chunks lemmas

- `doc.noun_chunks`: flat base noun phrases (a noun plus the words describing it). Needs the parser.
- Noun phrases in `extract`: drop chunks whose root is a pronoun, strip leading determiners and possessive pronouns, lowercase; `{"text", "count", "sections"}`, top 25, count desc then text asc.
- Section of a span = the section with `char_start <= span.start_char < char_end`. `doc = nlp(analyze(...)["text"])`, so offsets match the sections.
- Lemmas: `spacy_features.lemmas(doc)` = lowercase alphabetic `token.lemma_`, stopwords kept, punctuation and spaces dropped (English uses the rule-based lemmatizer).
- Hand lemmas to NLTK as a plain `list[str]`: the build calls `nltk_features.lemma_richness(lemmas(doc))`, so the NLTK module never imports spaCy. Live results have `lemma_richness: null`.

## Deeper reference
- [`knowledge/spacy-expert/noun-chunks-lemmas.md`](../../../knowledge/spacy-expert/noun-chunks-lemmas.md)

## Sources
- https://spacy.io/usage/linguistic-features#noun-chunks
- https://spacy.io/usage/linguistic-features#lemmatization
