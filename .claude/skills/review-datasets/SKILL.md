---
name: review-datasets
description: "The project's texts and labelled data: the 13-text library (5 NLTK inaugural speeches, 4 public-domain songs, 4 movie_reviews samples) and the VADER evaluation data (seeded 200-review movie_reviews sample, full movie_reviews, sentence_polarity). Use when loading, sampling, describing or citing texts or evaluation data."
user-invocable: false
---

# Review datasets (library and evaluation data)

- Library (`data/corpus.json`, loaded by `pipeline/dataset.py::load_library`): 5 `inaugural` addresses (1789 Washington, 1865 Lincoln, 1933 Roosevelt, 1961 Kennedy, 2009 Obama; US government works), 4 public-domain songs in `data/lyrics/*.txt` (Amazing Grace, The Star-Spangled Banner, America the Beautiful, Home on the Range), 4 `movie_reviews` (2 pos, 2 neg).
- Song texts were typed by hand and not yet checked against a scan; say so, never claim more.
- `movie_reviews`: 2,000 lowercased, pre-tokenized reviews (1,000 pos, 1,000 neg), one sentence per line, CC BY 4.0. Display text = `detokenize_review(fileid)` (TreebankWordDetokenizer per line, joined by a space).
- Evaluation headline: `eval_reviews("sample")` = 100 pos + 100 neg, `random.Random(42)`, sorted fileids. Reference: `eval_reviews("full")` (2,000) and `eval_sentences()` (all 10,662 `sentence_polarity` snippets, CC BY 4.0).
- IMDB is not used. Raw corpora never ship to the browser.

## Deeper reference
- [`knowledge/dataset-curator/library.md`](../../../knowledge/dataset-curator/library.md)
- [`knowledge/dataset-curator/movie-reviews.md`](../../../knowledge/dataset-curator/movie-reviews.md)
- [`knowledge/dataset-curator/sentence-polarity.md`](../../../knowledge/dataset-curator/sentence-polarity.md)

## Sources
- https://www.cs.cornell.edu/people/pabo/movie-review-data/
- https://www.nltk.org/howto/corpus.html
