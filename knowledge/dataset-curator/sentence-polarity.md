# `sentence_polarity`: Sentence Polarity Dataset v1.0 (Pang & Lee, 2005)

Source: `nltk_data/corpora/sentence_polarity/README.txt` (from the authors' page).

- `rt-polarity.pos`: **5,331** positive snippets; `rt-polarity.neg`: **5,331** negative snippets.
- "Each line in these two files corresponds to a single snippet (usually containing roughly one single sentence); all snippets are down-cased."
- From Rotten Tomatoes review snippets; labelled automatically from the review's "fresh"/"rotten" status.
- NLTK's copy: line endings converted to Unix, some characters converted from ISO-8859-1 to UTF-8, NEL (`\x85`) replaced with a space.

## NLTK access
```python
from nltk.corpus import sentence_polarity as sp
sp.categories()                  # ['neg', 'pos']
sp.sents(categories="pos")[:2]   # lists of tokens
```

## Use in the project
Reference sentence-level evaluation of VADER (our scoring unit is the sentence): `dataset.eval_sentences()` returns the raw stripped lines, `eval.json` result `sentence_polarity_full`. Verified baseline: compound ≥ 0 → positive gives **0.612** accuracy on all 10,662 snippets (first build: 0.6118; raw lines and joined tokens give the same).

## Citation and license
- Pang, B. & Lee, L. (2005). *Seeing stars: Exploiting class relationships for sentiment categorization with respect to rating scales.* Proceedings of the ACL.
- License: **CC BY 4.0** (NLTK data index; the README's attribution line reads: "... by Bo Pang and Lillian Lee is licensed under CC BY 4.0 International").

## Sources
- http://www.cs.cornell.edu/people/pabo/movie-review-data/
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml (`sentence_polarity` entry)
