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
| `inaugural` | C-Span Inaugural Address Corpus (1789-2021) | 340 KB | none stated; US government works | build only |

## Commands
```bash
# Build (Netlify): download into the repo-local folder; -e stops on error but still exits 0, so guard after it
python -m nltk.downloader -e -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural
export NLTK_DATA=$PWD/nltk_data      # the default search path does not include ./nltk_data
```
```python
import nltk
nltk.data.path.insert(0, "/abs/path/nltk_data")   # or set NLTK_DATA before starting Python
nltk.data.find("tokenizers/punkt_tab/english/")   # raises LookupError with a download hint if missing
```
- Search order: `nltk.data.path` (from `NLTK_DATA`, then user and system locations).
- `vader_lexicon` stays zipped (`unzip="0"` in the index); NLTK reads it inside the zip.

## Browser bundle
`python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site` writes `site/pyodide/nltk_data.zip` with entries under `nltk_data/`: `tokenizers/punkt_tab/english/**`, `corpora/stopwords/english`, `sentiment/vader_lexicon.zip`. Verified: about **191 KB** (329 KB unpacked), deterministic, works in CPython and Pyodide; budget 1 MB. The all-language `punkt_tab` zip was 4.5 MB, which is why only English ships. Unpacked by the worker with `pyodide.unpackArchive` into `/home/pyodide`. See `../pyodide-engineer/filesystem-nltk-data.md`.

## Gotchas
- NLTK 3.10.x refuses downloads through an HTTP proxy unless `NLTK_ALLOW_PROXIED_URLOPEN=1`. With our 3.9.4 pin this doesn't apply, but it does if anyone upgrades.
- Never commit `nltk_data/` to git (`.gitignore` it). The build recreates it. In this sandbox never run `nltk.download`; the data is already in `./nltk_data`.

## Sources
- https://www.nltk.org/data.html
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
- https://github.com/nltk/nltk/blob/develop/nltk/downloader.py
