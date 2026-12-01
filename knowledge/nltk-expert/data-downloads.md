# NLTK data packages

NLTK code and NLTK data are separate. Data packages are listed in the NLTK data index (`index.xml` in `nltk/nltk_data`, published at https://www.nltk.org/nltk_data/).

## Packages this project uses
| Package | Data index name | Zip size | License (from the index) | Needed in |
|---|---|---|---|---|
| `punkt_tab` | Punkt Tokenizer Models | 4.3 MB | (not stated) | build + browser |
| `stopwords` | Stopwords Corpus | 38 KB | (not stated) | build + browser |
| `vader_lexicon` | VADER Sentiment Lexicon | 90 KB | MIT | build + browser |
| `movie_reviews` | Sentiment Polarity Dataset Version 2.0 | 4.0 MB | CC BY 4.0 | build only |
| `sentence_polarity` | Sentence Polarity Dataset v1.0 | 490 KB | CC BY 4.0 | build only |

## Commands
```bash
# Build (Netlify): download into the repo-local folder
python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity
```
```python
import nltk
nltk.data.path.insert(0, "/abs/path/nltk_data")   # or set NLTK_DATA before starting Python
nltk.data.find("tokenizers/punkt_tab/english/")   # raises LookupError with a download hint if missing
```
- Search order: `nltk.data.path` (from `NLTK_DATA`, then user and system locations).
- `vader_lexicon` stays zipped (`unzip="0"` in the index); NLTK reads it inside the zip.

## Browser bundle
`site/pyodide/nltk_data.zip` = `nltk_data/tokenizers/punkt_tab`, `nltk_data/corpora/stopwords`, `nltk_data/sentiment` (verified: 4.5 MB). Unpacked by the worker with `pyodide.unpackArchive` into `/home/pyodide`. See `../pyodide-engineer/filesystem-nltk-data.md`.

## Gotchas
- NLTK 3.10.x refuses downloads through an HTTP proxy unless `NLTK_ALLOW_PROXIED_URLOPEN=1`. With our 3.9.4 pin this doesn't apply, but it does if anyone upgrades.
- Never commit `nltk_data/` to git (`.gitignore` it). The build recreates it.

## Sources
- https://www.nltk.org/data.html
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
- https://github.com/nltk/nltk/blob/develop/nltk/downloader.py
