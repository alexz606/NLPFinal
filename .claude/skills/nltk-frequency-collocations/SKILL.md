---
name: nltk-frequency-collocations
description: "NLTK stopwords, FreqDist, n-grams and collocations (PMI, likelihood ratio). Use when computing top words, repeated phrases or collocations for a speech, song or review."
user-invocable: false
---

# Nltk frequency collocations

- Words = `word_tokenize(sentence)`, lowercased, kept if `isalpha()` (hyphenated compounds and numbers drop out; a deliberate team decision).
- Top words drop `stopwords.words("english")` (198 words in 3.9.4), words under 3 letters, and for `kind == "review"` also `{"film", "movie"}`. Never filter for richness or VADER. Lists: 25 overall, 5 per section, count desc then word asc.
- Collocations are built **per sentence**: `BigramCollocationFinder.from_documents(sentence_token_lists)`, so no pair spans a sentence boundary. Then `apply_freq_filter(2)`, `apply_word_filter(lambda w: len(w) < 3 or w in stopwords)`, score with `BigramAssocMeasures.likelihood_ratio`, top 10 sorted score desc then phrase asc.
- Use `likelihood_ratio` for short texts; PMI over-rewards rare pairs.
- `FreqDist(tokens)`: `.most_common(n)`, `.N()`, `.B()`, `.hapaxes()`, `.r_Nr()`.
- Return plain JSON-ready dicts (`{"phrase", "words", "count", "score"}`), scores rounded to 3 dp.

## Deeper reference
- [`knowledge/nltk-expert/freqdist-collocations.md`](../../../knowledge/nltk-expert/freqdist-collocations.md)
- [`knowledge/nltk-expert/stopwords.md`](../../../knowledge/nltk-expert/stopwords.md)

## Sources
- https://www.nltk.org/howto/collocations.html
- https://www.nltk.org/api/nltk.probability.FreqDist.html
