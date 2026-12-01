# FreqDist, n-grams and collocations

## FreqDist (`nltk.probability.FreqDist`, a `Counter` subclass)
```python
from nltk import FreqDist
fd = FreqDist(tokens)
fd.N()            # number of tokens (outcomes)
fd.B()            # number of distinct types (bins)
fd.most_common(20)
fd.hapaxes()      # types seen exactly once
fd.r_Nr()         # {r: number of types seen r times}, the frequency spectrum, for Yule's K
fd.freq("good")   # relative frequency
```
Richness from FreqDist:
- TTR = `fd.B() / fd.N()`
- Root TTR = `fd.B() / sqrt(fd.N())`
- Hapax ratio = `len(fd.hapaxes()) / fd.B()`
- Yule's K = `10_000 * (sum(r*r*Nr for r, Nr in fd.r_Nr().items()) - N) / N**2`
- MATTR(w) = mean over i of `len(set(tokens[i:i+w])) / w` (compute with a sliding Counter for O(n))

## Collocations (from the NLTK collocations HOWTO / doctest)
```python
import nltk
from nltk.collocations import BigramCollocationFinder, TrigramCollocationFinder
bigram_measures = nltk.collocations.BigramAssocMeasures()
finder = BigramCollocationFinder.from_words(tokens)
finder.apply_freq_filter(3)                      # ignore pairs seen < 3 times
ignored = set(nltk.corpus.stopwords.words("english"))
finder.apply_word_filter(lambda w: len(w) < 3 or w.lower() in ignored)
finder.nbest(bigram_measures.likelihood_ratio, 10)
finder.score_ngrams(bigram_measures.raw_freq)    # [(pair, score), ...]
```
- Measures: `raw_freq`, `pmi`, `likelihood_ratio`, `chi_sq`, `student_t`, `poisson_stirling`, `jaccard`.
- The HOWTO shows that PMI without a frequency filter ranks one-off pairs first; it applies `apply_freq_filter` before trusting PMI.
- Trigrams: `TrigramCollocationFinder` + `TrigramAssocMeasures`; 4-grams: `QuadgramCollocationFinder`.
- `BigramCollocationFinder.from_words(tokens, window_size=5)` finds non-adjacent pairs.

## Settings for this project (as built in `nltk_features._collocations`)
```python
finder = BigramCollocationFinder.from_documents(sentence_token_lists)   # one list per sentence
finder.apply_freq_filter(2)
finder.apply_word_filter(lambda w: len(w) < 3 or w in stopwords_en)
scored = finder.score_ngrams(BigramAssocMeasures.likelihood_ratio)
# rows {phrase, words, count, score(3 dp)}, sorted score desc then phrase asc, top 10
```
- **Per sentence:** `from_documents` treats each sentence as its own document, so no bigram spans a sentence (or stanza line) boundary. One text only; there are no corpus-level collocations.
- Tokens are the lowercased `isalpha()` words from `word_tokenize(sentence)`.

Verified on Lincoln 1861 (from our first research run): PMI with filter 3 gave `(expressly, say), (plainly, written), (united, states), (national, constitution)`.

## Other useful tools
- `nltk.ngrams(tokens, n)`, `nltk.bigrams(tokens)` for repeated-phrase detection.
- `nltk.Text(tokens).concordance("plot")` for keyword-in-context (good for a "where is this word used?" panel).

## Sources
- https://www.nltk.org/howto/collocations.html
- https://github.com/nltk/nltk/blob/develop/nltk/test/collocations.doctest
- https://www.nltk.org/api/nltk.probability.FreqDist.html
- https://github.com/nltk/nltk/blob/develop/nltk/test/probability.doctest
