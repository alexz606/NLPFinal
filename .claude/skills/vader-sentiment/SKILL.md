---
name: vader-sentiment
description: "VADER sentiment with NLTK's SentimentIntensityAnalyzer: compound score, thresholds, sentence-to-section averaging, known weaknesses. Use whenever sentiment is computed, shown, tested or explained."
user-invocable: false
---

# Vader sentiment

- `from nltk.sentiment import SentimentIntensityAnalyzer`; `sia.polarity_scores(s)` returns `neg`, `neu`, `pos`, `compound` (compound in [-1, 1], rounded to 4 places by NLTK).
- Labels: compound >= 0.05 positive, <= -0.05 negative, otherwise neutral (VADER authors' convention).
- Score **each sentence** (original case), then `compound_mean` per section and per text, plus pos/neu/neg shares per section. `sentiment_only(text, kind)` is the same code path for evaluation. On all 2,000 `movie_reviews`: whole-document 0.635, sentence mean (threshold 0.1) 0.682.
- Rules VADER applies: negation (`N_SCALAR = -0.74`), boosters (`B_INCR = 0.293`), ALL-CAPS emphasis (`C_INCR = 0.733`), "but" shifts weight to the clause after it, "!" amplifies. `compound` = normalize(sum, alpha=15).
- `movie_reviews` is lowercased, so the ALL-CAPS rule never fires there; speeches, lyrics and user text keep case.
- Weaknesses: sarcasm, domain words ("unpredictable plot"), archaic or poetic wording in speeches and hymns, long documents. Present as "lexicon-based tone", not ground truth.
- Needs data package `vader_lexicon`.

## Deeper reference
- [`knowledge/nltk-expert/vader.md`](../../../knowledge/nltk-expert/vader.md)
- [`knowledge/evaluation-docs-analyst/vader-evaluation.md`](../../../knowledge/evaluation-docs-analyst/vader-evaluation.md)

## Sources
- https://www.nltk.org/howto/sentiment.html
- https://github.com/nltk/nltk/blob/develop/nltk/sentiment/vader.py
- https://github.com/cjhutto/vaderSentiment
