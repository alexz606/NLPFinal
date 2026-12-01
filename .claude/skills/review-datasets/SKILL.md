---
name: review-datasets
description: "The project's review datasets: NLTK movie_reviews (Pang & Lee 2004), sentence_polarity (Pang & Lee 2005), and optional IMDB 50k (Maas et al. 2011). Use when loading, sampling, describing or citing review data."
user-invocable: false
---

# Review datasets

- `movie_reviews`: 2,000 IMDb newsgroup reviews, 1,000 pos and 1,000 neg. Lowercased, one sentence per line (MXTERMINATOR). Labels come from the reviewer's explicit rating (e.g. >= 3.5/5 stars positive, <= 2/5 negative). CC BY 4.0 per the NLTK data index.
- `sentence_polarity`: 5,331 positive and 5,331 negative Rotten Tomatoes snippets, lowercased. CC BY 4.0.
- IMDB (`stanfordnlp/imdb` on Hugging Face): 25k train, 25k test, 50k unlabelled, cased, contains `<br />` tags. HF lists license "other". Optional and offline only; it is too big for the Netlify build.
- App display set: a balanced, seeded sample of `movie_reviews` (e.g. 100 pos + 100 neg, seed 42). Evaluation uses the full sets.
- Review IDs = NLTK fileids with `/` replaced by `__` (e.g. `pos__cv000_29590`).

## Deeper reference
- [`knowledge/dataset-curator/movie-reviews.md`](../../../knowledge/dataset-curator/movie-reviews.md)
- [`knowledge/dataset-curator/sentence-polarity.md`](../../../knowledge/dataset-curator/sentence-polarity.md)
- [`knowledge/dataset-curator/imdb.md`](../../../knowledge/dataset-curator/imdb.md)

## Sources
- https://www.cs.cornell.edu/people/pabo/movie-review-data/
- https://huggingface.co/datasets/stanfordnlp/imdb
