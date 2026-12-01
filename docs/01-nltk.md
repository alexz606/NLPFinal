# 01 — What NLTK does best in this app

**Role in the app:** NLTK is the *counting and scoring* layer. It covers tokenizing, stopword filtering, vocabulary-richness metrics, frequency distributions, collocations, and **VADER sentiment per sentence and per section**. It also ships the public-domain speech corpora and the review datasets we use (see [03-datasets.md](03-datasets.md)).

- Library: `nltk` **3.10.4** at research time. **The project pins 3.9.4** to match Pyodide (see `knowledge/nltk-expert/versions-and-pyodide-parity.md`); outputs below are identical on 3.9.4.
- Original note: (PyPI, Apache-2.0, Python ≥ 3.10). It is pure Python, so it also installs in the browser via Pyodide/micropip. See [04-netlify-deployment.md](04-netlify-deployment.md).
- Everything below was **run and checked** on 2026-12-01 with nltk 3.10.4 / Python 3.13.

---

## 1. Data packages (download once, at build time)

```bash
python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon \
    inaugural state_union movie_reviews sentence_polarity
```

| Package | Used for | Notes |
|---|---|---|
| `punkt_tab` | `sent_tokenize`, `word_tokenize` | NLTK ≥ 3.9 uses `punkt_tab`. The old pickled `punkt` model was removed for security, so don't follow old tutorials that call `nltk.download('punkt')`. |
| `stopwords` | English stopword list (~198 words) | Lyrics need extra stopwords, e.g. `oh, yeah, la, na, ooh, gonna`. |
| `vader_lexicon` | `SentimentIntensityAnalyzer` | About 7.5k lexicon entries |
| `inaugural`, `state_union` | Bundled public-domain speeches | See 03-datasets |
| `movie_reviews`, `sentence_polarity` | Labelled review data for evaluating sentiment | See 03-datasets |

All of these together come to about 32 MB on disk.

> ⚠️ **Gotcha (verified):** in NLTK 3.10, `nltk.download()` **refuses to fetch through an HTTP(S) proxy** by default. It prints a message about the proxy not being trusted as SSRF-safe. Behind a proxy (corporate network, some CI, our dev container), set `NLTK_ALLOW_PROXIED_URLOPEN=1`. Netlify's build image normally has no proxy, but if you see this error during a build, set that variable in `netlify.toml`.

Point NLTK at the folder with `nltk.data.path.insert(0, "nltk_data")` or the `NLTK_DATA` environment variable.

## 2. Tokenizing and sentence splitting

```python
import nltk
sents = nltk.sent_tokenize(text)              # Punkt; handles "Mr.", "U.S." etc.
words = [w.lower() for w in nltk.word_tokenize(text) if w.isalpha()]
```

- `sent_tokenize` (Punkt) gives the **sentences** used for sentence-level VADER scores.
- `word_tokenize` (Treebank + Punkt) splits contractions (`don't` → `do`, `n't`). Filter with `isalpha()` before counting vocabulary.
- **Lyrics caveat:** lyrics often have no punctuation. Treat **each line as a sentence** (`text.splitlines()`), and blank lines as stanza/section breaks. Don't rely on Punkt for lyrics.
- Alternatives: `RegexpTokenizer(r"[A-Za-z']+")` for fast, predictable tokens, or `TweetTokenizer` if lyrics contain informal spellings.

## 3. Vocabulary richness (lexical diversity)

NLTK has no single "richness" function, but `FreqDist` gives every count we need:

```python
from nltk import FreqDist
fd = FreqDist(words)
N, V = fd.N(), fd.B()                    # tokens, types
ttr = V / N                               # type-token ratio
hapax = len(fd.hapaxes())                 # words used exactly once
```

| Metric | Formula | Why |
|---|---|---|
| **TTR** | V / N | Simple, but falls as text gets longer, so it can't compare a 300-word song with a 5,000-word speech |
| **Root TTR (Guiraud)** | V / √N | Less sensitive to length |
| **MATTR** (moving-average TTR, window 50–100) | mean TTR over a sliding window | **Recommended headline metric.** Comparable across lengths and easy to compute **per section** |
| **Hapax ratio** | hapaxes / V | Shows "rare word" use |
| **Yule's K** | 10⁴·(Σ m²·V_m − N)/N² | Classic length-robust measure, available from `fd.r_Nr()` |
| **MTLD** | McCarthy & Jarvis 2010 | Optional, best-studied length-robust measure (~20 lines to implement) |

Verified example: Lincoln's 1861 inaugural address has **3,625 tokens, 1,002 types, TTR 0.276, and 135 sentences**.

**Decision for the app:** show MATTR (window = 50) per section plus TTR/hapax for the whole text. Compute on **lemmas from spaCy** *and* on raw lowercased tokens, so users can see the difference ("ran/run/running" count as one lemma).

## 4. Frequency and collocations

```python
from nltk.corpus import stopwords
from nltk.collocations import BigramCollocationFinder, BigramAssocMeasures, TrigramCollocationFinder
sw = set(stopwords.words("english"))
top = FreqDist(w for w in words if w not in sw).most_common(20)

f = BigramCollocationFinder.from_words(words)
f.apply_freq_filter(3)                    # drop noise; use 2 for short lyrics
f.apply_word_filter(lambda w: w in sw)
f.nbest(BigramAssocMeasures.pmi, 10)      # or likelihood_ratio (more stable on small texts)
```

Verified on Lincoln 1861:
- Top content words: `constitution 24, people 20, union 20, states 19, government 18`
- PMI collocations: `(expressly, say), (plainly, written), (united, states), (national, constitution)`

Tips:
- Use **`likelihood_ratio`** for short texts such as songs. PMI over-rewards rare pairs.
- Collocations work well on **repeated hooks/choruses** in lyrics. Trigrams (`TrigramCollocationFinder`) often recover the chorus line.
- `nltk.Text(words).concordance("freedom")` gives keyword-in-context. It's cheap to add to the UI as a "where is this word used" view.
- `nltk.ngrams` / `FreqDist` over bigrams gives repeated-phrase detection (chorus detection).

## 5. VADER sentiment, by sentence and by section

```python
from nltk.sentiment import SentimentIntensityAnalyzer
sia = SentimentIntensityAnalyzer()
sia.polarity_scores("I have a dream today!")
# {'neg': 0.0, 'neu': ..., 'pos': ..., 'compound': ...}   compound ∈ [-1, 1]
```

- VADER (Hutto & Gilbert, ICWSM 2014) is a **lexicon + rules** model. It handles negation ("not good"), intensifiers ("very"), ALL-CAPS, "!" and "but" contrast. No training is needed, it runs in milliseconds, and it is pure Python, so it works in Pyodide.
- Standard thresholds: `compound ≥ 0.05` positive, `≤ −0.05` negative, otherwise neutral.
- **VADER was built for short texts.** Score **each sentence (or lyric line)**, then **average per section**. Don't score a whole document at once (see the accuracy numbers below).
- **Sections:**
  - Speeches: paragraph breaks (`\n\n`). If there are none, use N equal sentence chunks (5–10) so we can plot the "arc".
  - Lyrics: stanzas (blank-line separated). Label any repeated stanza as "chorus" (exact or ≥ 80% token overlap).
- Verified example: Lincoln 1861 split into 5 equal chunks has mean compound **[0.228, 0.086, −0.096, 0.033, 0.004]**. That's a readable arc for a line chart.

**Measured accuracy (our own run on NLTK's bundled review data):**

| Evaluation | Accuracy |
|---|---|
| `sentence_polarity` (10,662 review snippets), compound ≥ 0 → pos | **0.612** |
| `movie_reviews` (2,000 full reviews), whole-doc compound | **0.635** |
| `movie_reviews`, *mean of sentence compounds*, threshold 0.1 | **0.679** |

So averaging sentence scores beats scoring the whole document. VADER is a reasonable *descriptive* tool, not a state-of-the-art classifier. The app should present it as "lexicon-based tone", and the report should cite these numbers as a limitation. Archaic speech and poetic lyrics are out of VADER's domain (it was tuned on social media).

## 6. Other NLTK features worth considering

- `nltk.pos_tag` (Averaged Perceptron): a cross-check against spaCy's tags, which is useful for the "both libraries" story in the write-up.
- `WordNetLemmatizer` + `wordnet`: an alternative lemmatizer to compare with spaCy's (needs the `wordnet` data package).
- `nltk.corpus.cmudict`: syllable counts give **readability** (Flesch–Kincaid) and rhyme detection for lyrics. This is a cheap "wow" feature.
- `nltk.Text.dispersion_plot`: idea for a "word dispersion" chart (re-implement in JS for the web).

## 7. Division of labour: NLTK vs spaCy (summary)

| Task | Use | Why |
|---|---|---|
| Sentence/line split for sentiment | **NLTK** Punkt (speeches); line split (lyrics) | Fast and predictable |
| Token counts, TTR/MATTR, hapax, Yule's K | **NLTK** `FreqDist` | Built for counting |
| Stopwords, frequency, n-grams, collocations | **NLTK** | `collocations` module has no spaCy equivalent |
| Sentiment per sentence/section | **NLTK** VADER | spaCy has no built-in sentiment |
| Lemmas, POS, NER, noun chunks, dependencies | **spaCy** | See [02-spacy.md](02-spacy.md) |

## Sources
- NLTK on PyPI (version and license): https://pypi.org/project/nltk/
- NLTK HOWTOs (collocations, sentiment): https://www.nltk.org/howto.html
- Hutto & Gilbert (2014), *VADER: A Parsimonious Rule-based Model for Sentiment Analysis of Social Media Text*, ICWSM. Code: https://github.com/cjhutto/vaderSentiment
- McCarthy & Jarvis (2010), *MTLD, vocd-D, and HD-D*, Behavior Research Methods (vocabulary-richness metrics)
- Covington & McFall (2010), *Cutting the Gordian Knot: The Moving-Average Type–Token Ratio (MATTR)*
