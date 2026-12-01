# Vocabulary richness (lexical diversity) metrics

Definitions and references as documented by the LexicalRichness project (README; MIT), where w = number of words (tokens) and t = number of unique terms (types).

| Metric | Formula | Reference |
|---|---|---|
| TTR | t / w | Chotlos 1944; Templin 1957 |
| Root TTR (RTTR) | t / √w | Guiraud 1954, 1960 |
| Corrected TTR (CTTR) | t / √(2w) | Carroll 1964 |
| Herdan's C | log t / log w | Herdan 1960, 1964 |
| Maas | (log w − log t) / (log w)² | Maas 1972 |
| MSTTR | mean TTR of consecutive non-overlapping segments | Johnson 1944 |
| **MATTR** | mean TTR of every moving window of size n | Covington 2007; Covington & McFall 2010 |
| MTLD | mean length of word runs that keep TTR above a threshold (README example uses 0.72) | McCarthy 2005; McCarthy & Jarvis 2010 |
| HD-D | sum over terms of P(term appears in a random draw of n words) / n (default draws 42) | McCarthy & Jarvis 2007 |
| Yule's K | 10⁴ · (Σ r²·V_r − w) / w² | Yule 1944; Tweedie & Baayen 1998 |

README example on a 57-word text: TTR 0.684, RTTR 5.166, MATTR(25) 0.835, MTLD(0.72) 46.79, HD-D(42) 0.747, Yule's K 153.89.

## Why the project uses MATTR (window 50)
- TTR falls as texts get longer, so it can't compare a 105-word song with a 2,385-word speech. Moving windows remove most of that length effect.
- MATTR needs ≥ 50 tokens. Many sections are shorter (song stanzas, short speech paragraphs): then `mattr = ttr` and `mattr_window = n`, so the JSON says which was used. Explain this in the UI tooltip and the report.
- It's easy to explain: "share of different words in every 50-word stretch".

## Lemma vs surface form
Compute both: surface (NLTK tokens, `nltk.richness`) and lemma-based (spaCy lemmas, `nltk.lemma_richness`, built texts only). The gap shows how much variety is just inflection (run/ran/running).

## Sources
- https://github.com/LSYS/LexicalRichness (README: formulas and references)
- https://lexicalrichness.readthedocs.io/
- Covington, M. A. & McFall, J. D. (2010). Cutting the Gordian Knot: The Moving-Average Type–Token Ratio (MATTR). *Journal of Quantitative Linguistics* 17(2).
- McCarthy, P. M. & Jarvis, S. (2010). MTLD, vocd-D, and HD-D. *Behavior Research Methods* 42(2).
