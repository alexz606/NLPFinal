---
name: sentiment-evaluation
description: "Evaluating VADER against labelled reviews: accuracy, precision, recall, F1, confusion matrix and error analysis with nltk.metrics. Use when producing eval.json, the About-the-model panel or the report."
user-invocable: false
---

# Sentiment evaluation

- Datasets: `movie_reviews` (2,000 docs, document level) and `sentence_polarity` (10,662 snippets, sentence level).
- Use `nltk.metrics`: `accuracy(reference, test)`, `precision/recall/f_measure(reference_set, test_set)`, `ConfusionMatrix(reference, test)`.
- Report at least: whole-document compound (threshold 0) vs mean-of-sentences (threshold 0.1) on `movie_reviews`, and compound >= 0 on `sentence_polarity`.
- Verified baselines: 0.635, 0.679, 0.612. A regression of more than 0.01 means the pipeline changed; investigate before release.
- Error analysis: sample 20 misclassified reviews and tag the cause (sarcasm, negation scope, plot summary, domain words, mixed review).
- Never tune thresholds on the same data you report on without saying so.

## Deeper reference
- [`knowledge/evaluation-docs-analyst/vader-evaluation.md`](../../../knowledge/evaluation-docs-analyst/vader-evaluation.md)
- [`knowledge/evaluation-docs-analyst/metrics.md`](../../../knowledge/evaluation-docs-analyst/metrics.md)

## Sources
- https://www.nltk.org/howto/metrics.html
- https://www.nltk.org/howto/sentiment.html
