---
name: vocabulary-richness
description: "Vocabulary richness (lexical diversity) metrics: TTR, root TTR, MATTR, hapax ratio, Yule's K, MTLD. Use when computing, displaying or explaining richness per review or per section."
user-invocable: false
---

# Vocabulary richness

- TTR = types / tokens. Falls as text gets longer, so it can't compare a 120-word review with a 900-word review.
- Headline metric: **MATTR, window 50** (mean TTR over every 50-token window; Covington & McFall 2010). If a section has fewer than 50 tokens, report plain TTR and set `mattr_window` to the token count.
- Also report: root TTR (types / sqrt(tokens), Guiraud), hapax ratio (hapaxes / types), lemma types (spaCy lemmas counted with NLTK FreqDist).
- Optional: MTLD (threshold 0.72, McCarthy & Jarvis 2010), Yule's K.
- Compute on lowercased alphabetic tokens; stopwords are KEPT for richness.
- Round to 3 decimals in JSON. Label in the UI as "Vocabulary variety", with a one-line plain-language tooltip.

## Deeper reference
- [`knowledge/nltk-expert/freqdist-collocations.md`](../../../knowledge/nltk-expert/freqdist-collocations.md)
- [`knowledge/evaluation-docs-analyst/lexical-richness.md`](../../../knowledge/evaluation-docs-analyst/lexical-richness.md)

## Sources
- https://github.com/LSYS/LexicalRichness
- https://www.nltk.org/api/nltk.probability.FreqDist.html
