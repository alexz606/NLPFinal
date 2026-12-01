# NLTK tokenizers

Source: `nltk/tokenize/__init__.py` (the code behind https://www.nltk.org/api/nltk.tokenize.html).

## Sentence tokenizing
```python
nltk.sent_tokenize(text, language="english")
```
- Uses `PunktTokenizer(language)`, loaded from the **`punkt_tab`** data package (a tab-separated model; the old pickled `punkt` was retired for CVE-2024-39705).
- Punkt is unsupervised and knows English abbreviations, so "Mr. Smith" and "U.S." don't end a sentence.
- Other languages available in `punkt_tab`: Czech, Danish, Dutch, Estonian, Finnish, French, German, Greek, Italian, Malayalam, Norwegian, Polish, Portuguese, Russian, Slovene, Spanish, Swedish, Turkish (from the NLTK data index).

## Word tokenizing
```python
nltk.word_tokenize(text, language="english", preserve_line=False)
```
- Splits into sentences first (`preserve_line=False`), then runs NLTK's improved Treebank word tokenizer (`NLTKWordTokenizer`) on each sentence.
- `preserve_line=True` skips the sentence split; use it when the input is already one sentence (e.g. `movie_reviews` lines).
- Treebank conventions: `"don't"` → `["do", "n't"]`; punctuation becomes separate tokens; double quotes become ``` `` ``` and `''`.

Verified in Pyodide:
```
word_tokenize("The acting was not great, but the soundtrack is AMAZING!")
→ ['The','acting','was','not','great',',','but','the','soundtrack','is','AMAZING','!']
```

## Other tokenizers worth knowing
| Tokenizer | Use |
|---|---|
| `RegexpTokenizer(r"[A-Za-z']+")` | Fast, predictable word tokens for counting. In 3.10.x, every regex goes through `nltk.redos` (length/time limits) |
| `wordpunct_tokenize` | Splits on all punctuation (`"can't"` → `can`, `'`, `t`) |
| `TweetTokenizer` | Informal text, emoticons, hashtags; `reduce_len=True` shortens "sooooo" |
| `blankline_tokenize` | Splits on blank lines → paragraphs (used for sectioning) |

## Project rules (as built)
- Sentences: `sections.split` uses `PunktTokenizer("english").span_tokenize(block)` per blank-line block (speech, review), so char offsets are exact; lyrics use non-empty lines instead.
- Words: `word_tokenize(sentence_text)`, lowercase, keep `token.isalpha()`. Hyphenated compounds (`well-made`) and numbers drop out: a team decision, documented in the module docstring.
- For VADER: pass the **original sentence string** (VADER does its own tokenizing and uses case and punctuation).
- `movie_reviews` sample texts arrive detokenized (`dataset.detokenize_review`), so they go through the same Punkt path as any text. For evaluation, `sentiment_only(text, "review")` uses that path too.

## Sources
- https://www.nltk.org/api/nltk.tokenize.html
- https://github.com/nltk/nltk/blob/develop/nltk/tokenize/__init__.py
- https://www.nltk.org/api/nltk.tokenize.punkt.html
