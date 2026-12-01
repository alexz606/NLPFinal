# Knowledge: nltk-expert (Nell)

Read this index first, then the notes relevant to your task. All notes are condensed from official NLTK documentation and source (nltk.org is generated from the `nltk/nltk` and `nltk/nltk.github.com` repositories), plus results we verified by running the code.

| Note | Read when |
|---|---|
| [versions-and-pyodide-parity.md](versions-and-pyodide-parity.md) | **Always first.** Why we pin NLTK 3.9.4, and what breaks with 3.10.x in the browser |
| [tokenizers.md](tokenizers.md) | Splitting text into sentences or words |
| [stopwords.md](stopwords.md) | Filtering function words |
| [vader.md](vader.md) | Any sentiment work |
| [freqdist-collocations.md](freqdist-collocations.md) | Counts, richness, top words, collocations |
| [data-downloads.md](data-downloads.md) | Downloading or locating NLTK data packages |

Your modules (spec: `docs/plan.md` §3.1-3.2): `pipeline/sections.py` (`normalize`, `split(text, kind)`) and `pipeline/nltk_features.py` (`analyze(text, kind, max_chars=None)`, `sentiment_only(text, kind)`, `lemma_richness(lemmas)`). Both import only stdlib, `nltk` and `from . import sections`, and are copied to `site/py/pipeline/` for Pyodide.

Related notes in other folders:
- `../evaluation-docs-analyst/lexical-richness.md`: richness formulas
- `../pyodide-engineer/verified-test.md`: proof that our NLTK code runs in Pyodide
- `../dataset-curator/sectioning.md`: section rules for speeches, lyrics and reviews
- `../dataset-curator/library.md`: the 13 library texts
- `../dataset-curator/movie-reviews.md`: the review corpus format (lowercased, one sentence per line)
