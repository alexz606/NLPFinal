---
name: sentiment-evaluation
description: "Evaluating VADER against labelled movie reviews: accuracy, precision, recall, F1, confusion matrix and error analysis with nltk.metrics. Use when producing eval.json, the About-the-model panel or the report."
user-invocable: false
---

# Sentiment evaluation

- `python -m pipeline.evaluate --out site/data/eval.json` (separate from `build.py`). Prediction = `"pos"` if score >= threshold.
- Headline: `reviews_sample_sentence_mean` = the app's method (mean of per-sentence VADER compound via `sentiment_only(text, "review")`, threshold 0.1) on the seeded 200-review sample (100 pos + 100 neg, seed 42).
- Results in order: `reviews_sample_document`, `reviews_sample_sentence_mean`, `reviews_full_document`, `reviews_full_sentence_mean`, `sentence_polarity_full`.
- First build: sample document 0.625, sample sentence_mean 0.660; full document 0.635, full sentence_mean 0.682, sentence_polarity 0.612. Full-set values are the regression baselines (document and sentence_polarity exact to 3 dp, sentence_mean within 0.02 of 0.679).
- `nltk.metrics`: `accuracy(ref, test)`, `precision/recall/f_measure(ref_set, test_set)`; confusion rows = gold, columns = predicted. Give n and a confidence interval with every accuracy (n = 200 is small).
- `errors`: up to 8 misclassified sample reviews, sorted by fileid. The 0.1 threshold was chosen on the same data: say so.

## Deeper reference
- [`knowledge/evaluation-docs-analyst/vader-evaluation.md`](../../../knowledge/evaluation-docs-analyst/vader-evaluation.md)
- [`knowledge/evaluation-docs-analyst/metrics.md`](../../../knowledge/evaluation-docs-analyst/metrics.md)

## Sources
- https://www.nltk.org/howto/metrics.html
- https://www.nltk.org/howto/sentiment.html
