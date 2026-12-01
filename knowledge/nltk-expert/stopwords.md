# NLTK stopwords

- Package: `stopwords` ("Stopwords Corpus"; sources listed in the NLTK data index: the SMART English stop list (Cornell) and Snowball).
- Load: `from nltk.corpus import stopwords; sw = set(stopwords.words("english"))`.
- Size: **198** English words in the version we ship (verified in Pyodide with nltk 3.9.4).
- `stopwords.fileids()` lists all languages.
- `stopwords.words("english-extended")` exists only from NLTK 3.10.4 on, so it **can't be used** (we pin 3.9.4).

## How we use it
| Feature | Stopwords? |
|---|---|
| Top words | Remove NLTK English stopwords and words under 3 letters; for `kind == "review"` also `film`, `movie` (in `nltk_features.py`, no separate stoplist file) |
| Collocations | Word filter: under 3 letters or NLTK stopword |
| Vocabulary richness (TTR, MATTR, hapax) | **Keep** all words; removing stopwords changes the metric's meaning |
| VADER | Never filter. VADER needs "not", "but", "very" |

Note that the NLTK list contains negations and VADER's key words (verified: `not`, `no`, `nor`, `don't`, `very`, `but`). That's correct for frequency counts but is one more reason never to filter before sentiment.

## Sources
- https://www.nltk.org/data.html
- NLTK data index entry `stopwords`: https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
- https://www.nltk.org/howto/corpus.html (corpus readers, including `stopwords`)
