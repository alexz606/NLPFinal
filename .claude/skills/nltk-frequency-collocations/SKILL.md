---
name: nltk-frequency-collocations
description: "NLTK stopwords, FreqDist, n-grams and collocations (PMI, likelihood ratio). Use when computing top words, repeated phrases or collocations for a review or the corpus."
user-invocable: false
---

# Nltk frequency collocations

- Stopwords: `set(stopwords.words("english"))` (198 words in NLTK 3.9.4). Add domain stopwords for reviews (`film`, `movie`, `one`, `even`) only for "top words" views, never for richness metrics.
- `FreqDist(tokens)`: `.most_common(n)`, `.N()` tokens, `.B()` types, `.hapaxes()`, `.r_Nr()` frequency-of-frequencies, `.freq(w)`.
- Collocations: `BigramCollocationFinder.from_words(tokens)`, then `apply_freq_filter(k)` (k=2 for one review, 3+ for the corpus), `apply_word_filter(lambda w: len(w) < 3 or w in sw)`, then `nbest(BigramAssocMeasures.likelihood_ratio, 10)`.
- Use `likelihood_ratio` for short texts (one review); PMI over-rewards rare pairs. `TrigramCollocationFinder` for 3-grams.
- Return plain lists of strings/ints (JSON-ready), sorted deterministically (score desc, then alphabetical).

## Deeper reference
- [`knowledge/nltk-expert/freqdist-collocations.md`](../../../knowledge/nltk-expert/freqdist-collocations.md)
- [`knowledge/nltk-expert/stopwords.md`](../../../knowledge/nltk-expert/stopwords.md)

## Sources
- https://www.nltk.org/howto/collocations.html
- https://www.nltk.org/api/nltk.probability.FreqDist.html
