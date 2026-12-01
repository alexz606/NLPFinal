# Knowledge: dataset-curator (Dana)

Read this index first. Notes are condensed from the dataset READMEs that ship with NLTK (copied from the authors' Cornell page), the NLTK data index, `docs/plan.md` and what the first build verified.

| Note | Read when |
|---|---|
| [library.md](library.md) | **Always first.** The 13 library texts: speeches, songs, sample reviews; manifest rules |
| [movie-reviews.md](movie-reviews.md) | Sample reviews and the 200-review evaluation sample: format, labels, quirks |
| [sentence-polarity.md](sentence-polarity.md) | Sentence-level reference evaluation set |
| [licensing.md](licensing.md) | Licenses, attribution text, what may ship on the public site |
| [sectioning.md](sectioning.md) | How a speech, song or review is split into sections (nltk-expert owns the code; you review it) |
| [imdb.md](imdb.md) | Not used; only if the lead reconsiders a cased review set |

Rules:
- Every entry in `data/corpus.json` `datasets` has `id, name, version, license, license_source, license_caveats, citation, url, used_for`; `url` is `null` unless verified.
- Every text has a license, credit and a source note saying how it was obtained.
- Sampling is seeded and sorted (`random.Random(42)`, sorted fileids).
- Raw corpora never ship to the browser. The 4 sample reviews are shown in full (detokenized, credited, CC BY 4.0); the 200 evaluation reviews appear only as up to 8 error snippets in `eval.json`.
