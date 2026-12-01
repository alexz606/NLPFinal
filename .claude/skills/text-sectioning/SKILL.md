---
name: text-sectioning
description: "Rules for splitting a review into sections (paragraphs, or N equal sentence chunks) so sentiment and richness can be shown per section. Use when defining, implementing or testing sections."
user-invocable: false
---

# Text sectioning

- One function owns sectioning: `sections.split(text) -> list[section]`, used by NLTK and spaCy code alike so section indexes match.
- Rule 1: if the text has 2+ paragraphs (blank-line separated), each paragraph is a section.
- Rule 2: otherwise split sentences into `k = min(5, max(1, n_sentences // 3))` contiguous chunks of near-equal size.
- `movie_reviews`: one sentence per line, no paragraphs, so Rule 2 always applies.
- Each section records `index`, `label` ("Part 1"...), `char_start`, `char_end`, `sentence_indexes`.
- Deterministic: same input, same sections; no randomness.

## Deeper reference
- [`knowledge/dataset-curator/sectioning.md`](../../../knowledge/dataset-curator/sectioning.md)

## Sources
- docs/04-netlify-deployment.md
- https://www.nltk.org/api/nltk.tokenize.html
