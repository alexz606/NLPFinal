---
name: nltk-tokenizing
description: "NLTK sentence and word tokenizing for speeches, lyrics and reviews: punkt_tab, PunktTokenizer span_tokenize, word_tokenize. Use when splitting text into sentences or tokens, in the build or in Pyodide."
user-invocable: false
---

# Nltk tokenizing

- Sentences: `PunktTokenizer("english").span_tokenize(block)` inside `sections.split` (spans keep char offsets exact). Model `punkt_tab`; the pickled `punkt` is retired (CVE-2024-39705). Never call `nltk.download("punkt")`.
- Lyrics use lines, not Punkt, as units (see the text-sectioning skill).
- Words: `nltk.word_tokenize(sentence_text)` = Treebank-style; contractions split (`don't` -> `do`, `n't`). Counting vocabulary: lowercase, keep `w.isalpha()`.
- VADER gets the original-case sentence string, never tokens.
- `movie_reviews` raw text is lowercased and pre-tokenized; the library shows the detokenized text from `dataset.detokenize_review`, which `analyze` then tokenizes like any other text.
- Same code must run in CPython and Pyodide: import only `nltk` + standard library.

## Deeper reference
- [`knowledge/nltk-expert/tokenizers.md`](../../../knowledge/nltk-expert/tokenizers.md)
- [`knowledge/nltk-expert/data-downloads.md`](../../../knowledge/nltk-expert/data-downloads.md)

## Sources
- https://www.nltk.org/api/nltk.tokenize.html
- https://github.com/nltk/nltk/blob/develop/nltk/tokenize/__init__.py
