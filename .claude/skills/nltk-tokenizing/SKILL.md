---
name: nltk-tokenizing
description: "NLTK sentence and word tokenizing for reviews: punkt_tab, sent_tokenize, word_tokenize, RegexpTokenizer. Use when splitting review text into sentences or tokens, in the build or in Pyodide."
user-invocable: false
---

# Nltk tokenizing

- Sentences: `nltk.sent_tokenize(text)` (Punkt, model `punkt_tab`). NLTK >= 3.9 uses `punkt_tab`; the pickled `punkt` model is retired (CVE-2024-39705). Never call `nltk.download("punkt")`.
- Words: `nltk.word_tokenize(text)` = Punkt sentences + Treebank-style word tokenizer. Contractions split (`don't` -> `do`, `n't`). Use `preserve_line=True` to skip sentence splitting when the input is already one sentence.
- Counting vocabulary: keep `w.isalpha()` tokens, lowercase them. For predictable tokens use `RegexpTokenizer(r"[A-Za-z']+")`.
- `movie_reviews` text is already lowercased with one sentence per line: use `movie_reviews.sents(fileid)` / `.words(fileid)` instead of re-tokenizing raw text.
- Same code must run in CPython and Pyodide: import only `nltk` + standard library.

## Deeper reference
- [`knowledge/nltk-expert/tokenizers.md`](../../../knowledge/nltk-expert/tokenizers.md)
- [`knowledge/nltk-expert/data-downloads.md`](../../../knowledge/nltk-expert/data-downloads.md)

## Sources
- https://www.nltk.org/api/nltk.tokenize.html
- https://github.com/nltk/nltk/blob/develop/nltk/tokenize/__init__.py
