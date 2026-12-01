# The text library (13 texts in `data/corpus.json`)

Loaded by `pipeline/dataset.py::load_library()` in manifest order; `text = sections.normalize(raw)`. Ids match `^[a-z0-9-]+$`.

| Group (`group`) | Kind | Texts | Source |
|---|---|---|---|
| Inaugural addresses (`speeches`) | `speech` | 1789 Washington, 1865 Lincoln, 1933 F. D. Roosevelt, 1961 Kennedy, 2009 Obama (`speech-1961-kennedy`, ...) | NLTK `inaugural` corpus, `inaugural.raw("1961-Kennedy.txt")` |
| Public-domain songs (`songs`) | `lyrics` | Amazing Grace (Newton, 1779), The Star-Spangled Banner (Key, 1814), America the Beautiful (Bates, 1911 text), Home on the Range (traditional) (`song-amazing-grace`, ...) | `data/lyrics/<slug>.txt` |
| Sample reviews (`reviews`) | `review` | 4 `movie_reviews` files, 2 pos + 2 neg (`review-pos-cv000-29590`, ...) | `detokenize_review(fileid)`; see movie-reviews.md |

## Inaugural corpus
- NLTK `inaugural`: US presidential inaugural addresses, one file per address (`1961-Kennedy.txt`). Downloaded in the build (`inaugural` is in the downloader list) and never shipped to the browser.
- License: the corpus README has **no license text**. The texts are US government works (17 U.S.C. § 105), so public domain is our reading. Say "our reading"; don't invent a license line.
- Cased, real paragraphs: speeches section by paragraph (Kennedy has 27).

## Song files
- Format: stanzas separated by one blank line, one sung line per line, no chorus markers, no repeats beyond the printed text. Lyrics section by stanza.
- All four were **typed by hand and not checked against a scan**; every `source.note` says so. Home on the Range is the 1910 Lomax-style form, not the 1873 text (evaluation-docs-analyst review S1). A scan check is an open item.
- `source.url` stays `null` until a URL is verified.

## Manifest rules
- Every text has `source: {type, license, credit, url, note}` plus `corpus`/`fileid` (nltk) or `path` (file). The build publishes only `{license, credit, url, note}`.
- `datasets[]` entries use `id, name, version, license, license_source, license_caveats, citation, url, used_for` (as built; the plan's sketch had fewer keys).
- Only verified URLs; otherwise `null` plus a text citation. Verified offline: the Cornell data page (both READMEs) and the NLTK index `https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml`. `https://www.nltk.org/nltk_data/` was not verified (dataset-curator review S5).

## Sources
- `data/corpus.json`, `pipeline/dataset.py`, `docs/plan.md` §1, §3.4
- https://www.nltk.org/howto/corpus.html
