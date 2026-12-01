# Dana (dataset-curator) memory

## T1 run (speech + lyrics + review library)
- `sentence_polarity` raw lines reproduce the VADER baseline 0.612 (joined tokens also 0.612). `eval_sentences()` uses the raw stripped lines.
- `movie_reviews` files are tokenized (`it 's , film .`). `TreebankWordDetokenizer` per line, joined by a space, leaves no space before punctuation. Load_library uses this for review entries (plan's `text = normalize(raw)` alone would show tokenized text).
- Seeded sample: `random.Random(42)`, `rng.sample(sorted pos, 100)` then `rng.sample(sorted neg, 100)`. Two processes gave the same SHA-256.
- Licenses can be checked offline: `importlib.metadata.metadata(pkg)` gives nltk Apache-2.0, spacy MIT, en_core_web_sm MIT. Citation for VADER is in `nltk/sentiment/vader.py`. Dataset READMEs in `nltk_data/corpora/*/README` give the authors' URL and citations.
- URLs I could verify offline: `http://www.cs.cornell.edu/people/pabo/movie-review-data/` (both READMEs), `http://creativecommons.org/licenses/by/4.0/` (sentence_polarity README), NLTK index `https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml` (nltk/downloader.py). The plan's `https://www.nltk.org/nltk_data/` was not verifiable, so I did not use it.
- The inaugural README has no license text. Its public-domain status is our reading; flag it, don't invent a license line.
- Lyrics were typed from memory, not checked against a scan. Lyric URLs stay null. Ask for a scan check before the About page cites the texts.
- The knowledge note says `datasets` need `version` and `source_url`. The plan uses `url`. I used `url` and added `version` and `used_for`. Mira should reconcile the names.
- Knowledge note says reviews show only short excerpts; the plan shows the 4 sample reviews in full. Flagged as an open question for Olive.
- Shared checkout: a WIP checkpoint commit (`e9396a9`) swept in my `pipeline/dataset.py` and the data files before I finished. Do not assume the working tree equals the commit; check `git diff` first.
- Tests run with `python -m pytest tests/test_dataset.py -q -p no:cacheprovider` (18 pass, about 5 s).

## T2 fix round (Evan's review S1-S5, N1-N5; Dana items S3, S10)
- Home on the Range: stanzas 3-4 replaced by the lead's traditional verses; stanza 1 and chorus kept. Credit uses the lead's wording (Higley 1873 "My Western Home"; Lomax 1910). Note says "not the 1873 text". `year` changed 1873 -> 1910 (year of the printed text shown; build.py displays it). Lead should confirm.
- The movie_reviews README has NO license line; CC BY 4.0 comes only from the NLTK data index, which is not in the checkout. Cited the index URL and marked it "not re-checked offline".
- Inaugural README credits "Thanks to Kathleen Ahrens for compiling this corpus from the C-Span sources" and gives no license text.
- Manifest now has `license_source` (required) and `license_caveats` (required list) on datasets; optional `source.caveats` on texts. Added `vader_lexicon` dataset entry (was only in CREDITS).
- Pinned sample fingerprint: sha256 of "\n".join(sorted sample fileids) = c1e95ff5...eed39a; first three `neg/cv011_13044.txt`, `neg/cv032_23718.txt`, `neg/cv048_18380.txt`. Library reviews are disjoint from the sample (tested via `library_review_fileids()`).
- Git gotcha: a harness "WIP checkpoint" commit landed my edits in HEAD before I finished. Check `git show HEAD --stat` before assuming a diff exists.
- Test count now 31 (`python -m pytest tests/test_dataset.py -q -p no:cacheprovider`, about 5 s).
