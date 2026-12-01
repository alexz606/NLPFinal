# `movie_reviews`: Sentiment Polarity Dataset v2.0 (Pang & Lee, 2004)

Source: the README shipped in `nltk_data/corpora/movie_reviews/README` (copied from the authors' page, "Distributed with NLTK with permission from the authors").

## Contents
- **2,000** processed movie reviews: 1,000 in `pos/`, 1,000 in `neg/`.
- From the IMDb archive of the `rec.arts.movies.reviews` newsgroup.
- "processed down-cased text files": **all lowercase**.
- "Each line in each text file corresponds to a single sentence, as determined by Adwait Ratnaparkhi's sentence boundary detector MXTERMINATOR."
- Already tokenized: punctuation is space-separated (`"comic books , whether they're about superheroes ( batman , superman , spawn )"`).
- File names: cross-validation tag + original HTML id, e.g. `neg/cv114_19501.txt`. Ten folds: `cv000–cv099` = fold 1, ..., `cv900–cv999` = fold 10.

## How labels were made ("Rating Decision", Appendix A)
- Based on the first explicit rating in the original review; the maximum rating had to be explicit ("8/10", "four out of five").
- Five-star scale: ≥ 3.5 stars positive, ≤ 2 stars negative. Four-star scale: ≥ 3 positive, ≤ 1.5 negative. Letter grades: B or above positive (C- and below negative).
- Rating text was removed, but "only the rating information upon which the rating decision was based is guaranteed to have been removed". Some reviews may still contain other rating mentions.

## Use in the project
- **Library:** 4 reviews (2 pos, 2 neg), kind `review`, shown in full. Display text = `dataset.detokenize_review(fileid)`: `TreebankWordDetokenizer` per line, lines joined by a space (one paragraph, so sections are equal parts).
- **Evaluation headline:** `eval_reviews("sample")` = `rng = random.Random(42)`; `rng.sample(sorted pos, 100)` then `rng.sample(sorted neg, 100)`; returned sorted by fileid. Same SHA-256 across processes (verified).
- **Reference:** `eval_reviews("full")` = all 2,000.

## NLTK access
```python
from nltk.corpus import movie_reviews as mr
mr.fileids("pos")[:2]           # ['pos/cv000_29590.txt', ...]
mr.categories("neg/cv114_19501.txt")   # ['neg']
mr.raw(fid); mr.sents(fid); mr.words(fid)
```

## Quirks that affect the app
| Quirk | Effect | Mitigation |
|---|---|---|
| Lowercase | VADER's ALL-CAPS rule never fires; spaCy NER weaker (fragments, possessives as ORG/GPE) | Explain in About; speeches and songs are the cased entity showcase |
| No paragraphs | Can't section by paragraph | Equal parts (see sectioning.md) |
| Pre-tokenized spacing (`it 's`, `film ,`) | Display looks odd | `detokenize_review` (per line, joined by a space; no space before punctuation) |
| ~790 words avg (mean 792, median 745; verified) | Fine for VADER per sentence | — |

## Citation and license
- Pang, B. & Lee, L. (2004). *A Sentimental Education: Sentiment Analysis Using Subjectivity Summarization Based on Minimum Cuts.* Proceedings of the ACL.
- License per the NLTK data index: **Creative Commons Attribution 4.0 International** (copyright 2004 Bo Pang and Lillian Lee).

## Sources
- http://www.cs.cornell.edu/people/pabo/movie-review-data/ (authors' page)
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml (`movie_reviews` entry)
- https://www.nltk.org/howto/corpus.html
