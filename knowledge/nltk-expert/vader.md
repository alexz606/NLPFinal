# VADER in NLTK (`nltk.sentiment.vader`)

VADER = Valence Aware Dictionary and sEntiment Reasoner (Hutto & Gilbert, ICWSM 2014). It is a **lexicon + rules** model: no training, fast, pure Python, so it runs in Pyodide. Lexicon: `vader_lexicon` data package (MIT license).

## API
```python
from nltk.sentiment import SentimentIntensityAnalyzer
sia = SentimentIntensityAnalyzer()          # loads sentiment/vader_lexicon.zip/vader_lexicon/vader_lexicon.txt
sia.polarity_scores("I loved it.")          # {'neg': 0.0, 'neu': 0.204, 'pos': 0.796, 'compound': 0.5994}  (verified)
```
- `neg`, `neu`, `pos`: proportions of the text, summing to about 1.
- `compound`: the sum of word valences, normalized to [-1, 1] with `score / sqrt(score² + alpha)`, `alpha = 15`. Rounded to 4 places.
- Create the analyzer **once** and reuse it; loading the lexicon is the slow part.

## Rules (constants from `vader.py`)
| Rule | Effect |
|---|---|
| Booster words ("very", "extremely") | ± `B_INCR = 0.293` (`B_DECR` for "slightly", "kind of") |
| ALL-CAPS word when other words are not all caps | + `C_INCR = 0.733` to that word's intensity |
| Negation within 3 words before ("not", "never", "n't" words in `NEGATE`) | multiply by `N_SCALAR = -0.74` |
| "but" | words before "but" × 0.5, words after × 1.5 |
| "!" | +0.292 per "!" (counted up to 4) toward the sign of the sum |
| "?" | 2–3 question marks: +0.18 each; more than 3: +0.96 |
| Idioms / special cases ("kind of", "the bomb") | handled by special-case lists |

## Convention for labels
`compound >= 0.05` → positive, `compound <= -0.05` → negative, else neutral (from the VADER README).

## Verified examples (identical in CPython and Pyodide)
| Sentence | compound |
|---|---|
| "The acting was not great, but the soundtrack is AMAZING!" | 0.7539 |
| "I loved it." | 0.5994 |
| "Worst ending ever." | -0.6249 |

## How we apply it
1. Sentences come from `sections.split(text, kind)` (Punkt sentences, or lines for lyrics).
2. `polarity_scores` per sentence on the original-case text → `compound` and label per sentence.
3. Section: `compound_mean`, label, `n_sentences`, `pos_share`/`neu_share`/`neg_share`. Document: `compound_mean` = mean of all sentence compounds. Method name `vader_sentence_mean`.
4. `sentiment_only(text, kind)` returns the same block for `pipeline/evaluate.py`.

Measured on all 2,000 `movie_reviews`: whole-document compound ≥ 0 → **0.635**; mean of sentence compounds ≥ 0.1 → **0.682** (first build; 0.679 in research). On `sentence_polarity`: **0.612**. On the seeded 200-review sample (the app's headline): 0.660.

## Known weaknesses
- Built for short social-media text: long reviews dilute and plot summaries add noise.
- Sarcasm, domain meaning ("unpredictable" is good for plots), comparisons ("better than the first one").
- `movie_reviews` is lowercased, so the ALL-CAPS rule never fires on it.
- Speeches and hymns use archaic or formal wording the lexicon wasn't built for; present scores as lexicon-based tone.

## Sources
- https://www.nltk.org/howto/sentiment.html
- https://github.com/nltk/nltk/blob/develop/nltk/sentiment/vader.py
- https://github.com/cjhutto/vaderSentiment (README: thresholds, paper)
- Hutto, C.J. & Gilbert, E. (2014). VADER: A Parsimonious Rule-based Model for Sentiment Analysis of Social Media Text. ICWSM.
