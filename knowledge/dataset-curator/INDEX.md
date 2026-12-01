# Knowledge: dataset-curator (Dana)

Read this index first. Notes are condensed from the dataset READMEs that ship with NLTK (copied from the authors' Cornell page), the NLTK data index, and the Hugging Face IMDB dataset card.

| Note | Read when |
|---|---|
| [movie-reviews.md](movie-reviews.md) | **Always first.** The main corpus: format, labels, quirks |
| [sentence-polarity.md](sentence-polarity.md) | Sentence-level evaluation set |
| [imdb.md](imdb.md) | The optional larger, cased dataset |
| [licensing.md](licensing.md) | Licenses, attribution text, what may ship on the public site |
| [sectioning.md](sectioning.md) | How a review is split into sections |

Rules:
- Every dataset in `data/corpus.json` has `name, version, source_url, license, citation, used_for`.
- Sampling is seeded and sorted (`random.Random(42)`, sorted fileids).
- Raw corpora never ship to the browser; only derived JSON and short sentence excerpts of the sampled reviews.
