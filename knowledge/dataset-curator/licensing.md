# Licensing and attribution

## What we use
| Item | License | Source of the license info | Attribution we must give |
|---|---|---|---|
| `inaugural` (5 speeches) | Public domain: US government works (17 U.S.C. § 105) | Our reading; the corpus README has no license text | Credit "NLTK inaugural corpus" |
| Songs (4, `data/lyrics/`) | Public domain by publication date (1779, 1814, 1911 text; Home on the Range traditional) | Publication history | Author and first publication; say "typed by hand, not checked against a scan" |
| `movie_reviews` | CC BY 4.0 | NLTK data index | Bo Pang and Lillian Lee; cite ACL 2004; link the license |
| `sentence_polarity` | CC BY 4.0 | NLTK data index + README | Bo Pang and Lillian Lee; cite ACL 2005 |
| `vader_lexicon` / VADER | MIT | NLTK data index; vaderSentiment repo | Hutto & Gilbert 2014 |
| `punkt_tab`, `stopwords` | not stated in the index | NLTK data index | Credit NLTK |
| NLTK | Apache-2.0 | PyPI | Bird, Klein & Loper, NLTK |
| spaCy, `en_core_web_sm` | MIT (model trained on OntoNotes 5) | PyPI; model meta.json | Explosion |
| Pyodide | MPL-2.0 | Pyodide repo | Pyodide contributors |
| Chart.js | MIT | Chart.js repo | Credit it (missing from the first About text and `CREDITS.md`, review S4) |

Not used: IMDB (HF license "other"; see imdb.md).

## CC BY 4.0 in one paragraph
You may share and adapt the material for any purpose, if you give appropriate credit, link the license, and indicate if changes were made (https://creativecommons.org/licenses/by/4.0/). Showing the 4 sample reviews in full, and error snippets from the evaluation sample, with analysis on our public site is fine **with attribution**. We changed the text (detokenized for display); say so.

## Attribution text (for the About page and README)
> Speeches: NLTK inaugural corpus (US government works, public domain). Songs: public-domain texts, typed by hand.
> Movie reviews: *Sentiment Polarity Dataset v2.0* and *Sentence Polarity Dataset v1.0* by Bo Pang and Lillian Lee, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Text shown here is detokenized for display. Sentiment lexicon: VADER (Hutto & Gilbert, 2014), MIT License.

## Rules
- No text without a recorded license in `data/corpus.json`.
- No copyrighted song lyrics, no scraped reviews.
- Don't describe a text as checked against a source you haven't seen ("typed from memory" vs "from the standard text" disagreed between `corpus.json` and `CREDITS.md` in the first build).

## Sources
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
- https://creativecommons.org/licenses/by/4.0/
- https://github.com/cjhutto/vaderSentiment
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository
