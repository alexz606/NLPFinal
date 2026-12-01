# Licensing and attribution

## What we use
| Item | License | Source of the license info | Attribution we must give |
|---|---|---|---|
| `movie_reviews` | CC BY 4.0 | NLTK data index | Bo Pang and Lillian Lee; cite ACL 2004; link the license |
| `sentence_polarity` | CC BY 4.0 | NLTK data index + README | Bo Pang and Lillian Lee; cite ACL 2005 |
| `vader_lexicon` / VADER | MIT | NLTK data index; vaderSentiment repo | Hutto & Gilbert 2014 |
| `punkt_tab`, `stopwords` | not stated in the index | NLTK data index | Credit NLTK |
| NLTK | Apache-2.0 | PyPI | Bird, Klein & Loper, NLTK |
| spaCy, `en_core_web_sm` | MIT (model trained on OntoNotes 5) | PyPI; model meta.json | Explosion |
| Pyodide | MPL-2.0 | Pyodide repo | Pyodide contributors |
| Chart.js | MIT | Chart.js repo | — |
| IMDB (optional) | "other" (HF card) | HF card | Maas et al. 2011; don't redistribute the raw dataset |

## CC BY 4.0 in one paragraph
You may share and adapt the material for any purpose, if you give appropriate credit, link the license, and indicate if changes were made (https://creativecommons.org/licenses/by/4.0/). Showing excerpts of reviews with analysis on our public site is fine **with attribution**. We changed the text (detokenized for display); say so.

## Attribution text (for the About page and README)
> Movie reviews: *Sentiment Polarity Dataset v2.0* and *Sentence Polarity Dataset v1.0* by Bo Pang and Lillian Lee, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Text shown here is detokenized for display. Sentiment lexicon: VADER (Hutto & Gilbert, 2014), MIT License.

## Rules
- No text without a recorded license in `data/corpus.json`.
- No copyrighted song lyrics, no scraped reviews.

## Sources
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
- https://creativecommons.org/licenses/by/4.0/
- https://github.com/cjhutto/vaderSentiment
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository
