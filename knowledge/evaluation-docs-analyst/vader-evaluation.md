# Evaluating VADER on labelled reviews

## As built: `python -m pipeline.evaluate --out site/data/eval.json`
Prediction = `"pos"` if score ≥ threshold. Results, in order (first build, nltk 3.9.4):
| id | Data | Method | Threshold | n | Accuracy |
|---|---|---|---|---|---|
| `reviews_sample_document` | seeded sample | VADER compound of the whole review text | 0.0 | 200 | 0.625 |
| **`reviews_sample_sentence_mean`** (headline) | seeded sample | mean of sentence compounds, `sentiment_only(text, "review")` = the app's method | 0.1 | 200 | **0.660** |
| `reviews_full_document` | all `movie_reviews` | whole review | 0.0 | 2,000 | 0.635 |
| `reviews_full_sentence_mean` | all `movie_reviews` | sentence mean | 0.1 | 2,000 | 0.682 (0.6815) |
| `sentence_polarity_full` | all `sentence_polarity` | snippet compound | 0.0 | 10,662 | 0.612 (0.6118) |

- Sample = 100 pos + 100 neg, `random.Random(42)` on sorted fileids (`dataset.eval_reviews("sample")`).
- `eval.json` also holds per-label precision/recall/F1, confusion matrices (rows = gold, columns = predicted), up to 8 sample errors sorted by fileid, and dataset credits.
- `evaluate.py` gives a Wilson interval with each accuracy and a fold check (threshold chosen on folds 1-5, reported on 6-10). n = 200 is small: quote the interval in prose.
- Numbers in `site/content/about.json` are checked against `eval.json` by `tests/test_about_numbers.py`; never type a number by hand without that test.

## Research baselines (2026-12-01, nltk 3.10.4; 3.9.4 gives identical VADER output)
| Setting | Data | Accuracy |
|---|---|---|
| Whole review → `polarity_scores(raw)["compound"] >= 0` → pos | `movie_reviews`, 2,000 | **0.635** |
| Mean of per-sentence compounds `>= 0.1` → pos (Punkt `sent_tokenize` on raw) | `movie_reviews`, 2,000 | **0.679** |
| Same, but using the corpus's own lines as sentences (code below) | `movie_reviews`, 2,000 | **0.680** |
| Snippet compound `>= 0` → pos | `sentence_polarity`, 10,662 | **0.612** |

Interpretation:
- VADER is far better than chance (0.5) but far from supervised models trained on movie reviews. That's expected: it is a general-purpose lexicon tuned on social media.
- Averaging sentences helps (+4.4 points) because long reviews mix praise and complaint; this supports the app's per-section design.
- The 0.1 threshold for the mean was chosen during research on the same data. Say so, or choose it on folds 1–5 (`cv000–cv499`) and report on folds 6–10.

## Research procedure (before `evaluate.py` existed)
```python
from nltk.corpus import movie_reviews as mr
from nltk.metrics import accuracy, ConfusionMatrix, precision, recall, f_measure
ref, test = [], []
for fid in sorted(mr.fileids()):
    gold = mr.categories(fid)[0]
    lines = [l for l in mr.raw(fid).splitlines() if l.strip()]
    mean = sum(sia.polarity_scores(l)["compound"] for l in lines) / len(lines)
    ref.append(gold); test.append("pos" if mean >= 0.1 else "neg")
print(accuracy(ref, test)); print(ConfusionMatrix(ref, test))
```
Verified output (accuracy 0.680), `cm.pretty_format(sort_by_count=True, show_percents=True)`:
```
    |      n      p |
    |      e      o |
    |      g      s |
----+---------------+
neg | <37.9%> 12.1% |
pos |  19.9% <30.1%>|
----+---------------+
(row = reference; col = test)
```
At threshold 0.1 VADER errs toward **negative**: 19.9% of all reviews are positive reviews called negative, vs 12.1% the other way.

## Error analysis (for the report)
Sample 20 errors with `random.Random(42)` and tag each:
| Tag | Example pattern |
|---|---|
| Plot summary | negative events in the story, positive review |
| Sarcasm / irony | "what a masterpiece of boredom" |
| Negation scope | "not bad at all", long-distance negation |
| Domain words | "unpredictable", "dark", "creepy" are praise for some genres |
| Mixed review | balanced pros and cons, final verdict decides the label |
| Lowercase | no caps emphasis available |

## What to show in the app (About panel)
The headline (sample, sentence mean) with n and interval, the full-set reference numbers, the confusion matrix for the headline, one sentence on what VADER is, the limitations list (social-media lexicon applied to speeches and hymns; small n), and dataset credits.

## Sources
- https://www.nltk.org/howto/sentiment.html
- https://www.nltk.org/howto/metrics.html
- https://github.com/cjhutto/vaderSentiment
- `../dataset-curator/movie-reviews.md`, `../dataset-curator/sentence-polarity.md`
