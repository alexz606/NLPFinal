# Final report: Speech & Lyrics Analyzer

Repository: https://github.com/alexz606/NLPFinal

## Summary and limitations first

The app shows how tone (VADER sentiment) and vocabulary variety change from section to section of a speech, song or review. We measured the sentiment part on labelled movie reviews. Accuracy is the share of reviews whose predicted label (positive or negative) matches the label in the data; guessing scores 0.50.

- **Headline:** VADER averaging sentence scores labels **0.660** of a balanced 200-review sample correctly (132 of 200). The 95% interval is 0.592 to 0.722, about **plus or minus 6.5 points**.
- **The cut-off was chosen on the same corpus.** A review counts as positive at a fixed 0.1, chosen earlier on `movie_reviews`, so 0.660 is slightly optimistic.
- **Other views of the same method:** all 2,000 reviews 0.682 (interval 0.661 to 0.702); folds 6-10 alone (1,000 reviews) 0.671.
- It leans negative: on the sample it labels 80% of negative reviews correctly but only 52% of positive ones.
- We have **no labelled speeches or lyrics**, so we cannot say how accurate sentiment is on them. Read it as a reading aid.

Why the sample is the headline: it is the set the app displays and the error examples come from. Its price is the wide interval, so the full-set and folds 6-10 figures are given beside it.

## Problem

Show, for a text split into sections, how tone and vocabulary change, and who and what it mentions, using both NLTK and spaCy, with deployment only on Netlify (no servers, Functions or outside APIs).

## Data and licenses

| Data | Use | License / credit |
|---|---|---|
| `movie_reviews` (2,000 reviews, 1,000 pos, 1,000 neg) | evaluation; 4 sample reviews | CC BY 4.0, Pang and Lee, ACL 2004 |
| `sentence_polarity` (10,662 snippets, 5,331 each) | evaluation | CC BY 4.0, Pang and Lee, ACL 2005 |
| NLTK `inaugural`, 5 addresses | built-in texts | compiled by Kathleen Ahrens from C-SPAN sources; we treat the speeches as US government works in the public domain |
| 4 public-domain songs | built-in texts | typed by hand from the standard public-domain texts; not checked against a scan |
| VADER lexicon | sentiment | MIT, Hutto and Gilbert (2014) |
| NLTK (Apache-2.0), spaCy and `en_core_web_sm` (MIT, trained on OntoNotes 5), Chart.js (MIT), Pyodide (MPL-2.0) | software | see `data/CREDITS.md` and the in-app Resources page |

Labels: `movie_reviews` labels come from the reviewer's own rating. `sentence_polarity` labels are critics' fresh (positive) or rotten (negative) verdicts on Rotten Tomatoes, not star ratings.

## Method

- **NLTK** (build and browser): Punkt sentences, tokens, sections, VADER per sentence then averaged per section, vocabulary variety (MATTR, window 50), top words and collocations.
- **spaCy** (build only): `en_core_web_sm` entities (people, places, groups), a small EntityRuler for names we checked in our texts, noun chunks and lemmas.
- **Architecture:** Netlify build runs Python 3.13 and writes JSON to `site/data/`; the browser draws it; "Analyze your own text" runs NLTK 3.9.4 in Pyodide 314.0.8 in a worker. NLTK is pinned to the version inside Pyodide so both give the same numbers.
- **Evaluation** (`pipeline/evaluate.py`): three methods, all scoring the same detokenized review text the app scores.
  - Whole review: compound >= 0 is positive.
  - Mean of sentence compounds >= 0.1 is positive (the app's own path).
  - Single snippet compound >= 0 is positive (`sentence_polarity`).
- **Sample:** 100 positive and 100 negative reviews drawn with `random.Random(42)` from the sorted file ids.
- **Intervals:** 95% Wilson intervals. They cover sampling error only, not the cut-off choice.
- Note the cut-offs: VADER's own sentence label uses 0.05; the figures here use 0.1 (average of sentences) and 0 (whole review, single snippet).

## Results

| Method (cut-off) | Data | n | Accuracy | 95% interval |
|---|---|---|---|---|
| **Mean of sentences (0.1), headline** | balanced sample | 200 | **0.660** | 0.592 to 0.722 |
| Whole review (0) | balanced sample | 200 | 0.625 | 0.556 to 0.689 |
| Mean of sentences (0.1) | all reviews | 2,000 | 0.682 | 0.661 to 0.702 |
| Mean of sentences (0.1) | folds 6-10 | 1,000 | 0.671 | not computed |
| Whole review (0) | all reviews | 2,000 | 0.638 | 0.617 to 0.659 |
| Single snippet (0) | `sentence_polarity` | 10,662 | 0.612 | 0.603 to 0.621 |

Confusion matrices (rows: gold neg, pos; columns: predicted neg, pos):

| Row | Matrix |
|---|---|
| sample, mean of sentences | [[80, 20], [48, 52]] |
| all reviews, mean of sentences | [[783, 217], [420, 580]] |
| all reviews, whole review | [[447, 553], [171, 829]] |
| snippets | [[2137, 3194], [945, 4386]] |

What this says: averaging sentences beats scoring a whole review in one go (0.682 against 0.638 on all 2,000; the two 95% intervals do not overlap, while on the 200-review sample 0.660 against 0.625 is within sampling error). 0.682 is exactly 1,363 of 2,000 (0.6815, rounded half up).

**Threshold check.** Re-choosing the cut-off on folds 1-5 (cv000-cv499) gives 0.06. Scored on folds 6-10 it gives 0.668, against 0.671 for 0.1. So the cut-off is not what drives the result. This is a check, not a clean held-out test, because 0.1 was first chosen on the whole corpus.

**Reproducing the figures.** `NLTK_DATA=$PWD/nltk_data python -m pipeline.evaluate --out <file>` (about 25 s). The earlier baseline of 0.635 for whole reviews used the tokenized corpus file; scoring the detokenized text, as the app does, gives 0.638.

## Error analysis

On the sample, 48 positive reviews were called negative and 20 negative reviews were called positive. We did not tag a full error sample. Reading the 8 seeded examples in `eval.json` (not a systematic count), the causes are:
- plot summaries full of grim events inside a positive review;
- reviews that mix praise and complaint, where the final verdict decides the label;
- figurative language ("sucked my brains out" as praise);
- a closing verdict the word list cannot see.

Known VADER weaknesses: sarcasm, domain words ("unpredictable"), and `movie_reviews` being lowercase, so VADER's ALL-CAPS emphasis never fires.

## Limitations

- Lexicon-based tone, not truth. Tested on movie reviews only; speeches and lyrics are unmeasured.
- Wide headline interval; the cut-off was chosen on the same corpus.
- Lowercase `movie_reviews` hurts spaCy entities; facility and work-of-art labels are low confidence.
- spaCy output exists only for built-in texts.
- Songs were typed by hand and not checked against a scan.

## Future work

Label a small set of speeches and lyrics; tag a full error sample; use a held-out split from the start; compare with a supervised classifier.

## References

- Pang, B. and Lee, L. (2004). A Sentimental Education: Sentiment Analysis Using Subjectivity Summarization Based on Minimum Cuts. ACL 2004.
- Pang, B. and Lee, L. (2005). Seeing Stars: Exploiting Class Relationships for Sentiment Categorization with Respect to Rating Scales. ACL 2005.
- Hutto, C. J. and Gilbert, E. (2014). VADER: A Parsimonious Rule-based Model for Sentiment Analysis of Social Media Text. ICWSM-14. https://github.com/cjhutto/vaderSentiment
- Bird, S., Klein, E. and Loper, E. (2009). Natural Language Processing with Python. O'Reilly. https://www.nltk.org/
- spaCy: https://spacy.io/ ; model `en_core_web_sm`: https://spacy.io/models/en#en_core_web_sm
- Covington, M. and McFall, J. (2010). Cutting the Gordian Knot: the moving-average type-token ratio (MATTR). Journal of Quantitative Linguistics.
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
- NLTK data index: https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml
