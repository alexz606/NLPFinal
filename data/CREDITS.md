# Data and credits

Owner: dataset-curator. Every text in `data/corpus.json` has a recorded license and credit. Sources and licenses were checked against the files shipped in this checkout (`nltk_data/`, `data/lyrics/`) where a README or package metadata gave them. Anything not checked offline is marked as such.

## What we use

| Text group | Items | Source | License | Checked against |
|---|---|---|---|---|
| Inaugural addresses | 5 (1789 Washington, 1865 Lincoln, 1933 F. D. Roosevelt, 1961 Kennedy, 2009 Obama) | NLTK `inaugural` corpus (C-SPAN compilation by Kathleen Ahrens) | Public domain (US government works) | `nltk_data/corpora/inaugural/README`. The README gives no license text; the public-domain status is our reading of the speeches. |
| Public-domain songs | 4 (Amazing Grace, The Star-Spangled Banner, America the Beautiful, Home on the Range) | Typed into `data/lyrics/*.txt` from the standard public-domain texts | Public domain (published 1779, 1814, 1911 and 1873) | Not checked against a scan. No URL recorded (none verified). |
| Sample reviews | 4 (2 pos, 2 neg) | NLTK `movie_reviews` (Pang & Lee, v2.0) | CC BY 4.0 | `nltk_data/corpora/movie_reviews/README` |
| Evaluation sets | 200-review balanced sample, full 2,000 reviews, full 10,662 sentence snippets | NLTK `movie_reviews`, `sentence_polarity` (Pang & Lee) | CC BY 4.0 | `nltk_data/corpora/sentence_polarity/README.txt` |
| Sentiment lexicon | VADER | NLTK `vader_lexicon` | MIT (Hutto & Gilbert) | Cited in `nltk/sentiment/vader.py`. The MIT license is from the vaderSentiment project, not checked in this checkout. |
| NLTK library | NLTK 3.9.4 | PyPI | Apache-2.0 | Installed package metadata |
| spaCy and `en_core_web_sm` 3.8.0 | spaCy 3.8.18, model 3.8.0 | PyPI | MIT (model trained on OntoNotes 5) | Installed package metadata |

The IMDB dataset is not used. It is not in the corpus and not shipped.

## Credits text (About page and README)

> **Data & credits.** Inaugural addresses come from the NLTK inaugural corpus, which compiles U.S. presidential inaugural addresses from C-SPAN sources; these are U.S. government works in the public domain. Four songs are public domain (published 1779 to 1911): "Amazing Grace" (John Newton, 1779), "The Star-Spangled Banner" (Francis Scott Key, 1814), "America the Beautiful" (Katharine Lee Bates, 1911 text) and "Home on the Range" (Brewster M. Higley, 1873, traditional). Sample reviews and all evaluation figures come from *Sentiment Polarity Dataset v2.0* and *Sentence Polarity Dataset v1.0* by Bo Pang and Lillian Lee, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Review text is shown detokenized for display. Sentiment scores use the VADER lexicon (Hutto & Gilbert, 2014; MIT License), through NLTK (Bird, Klein & Loper; Apache-2.0). People, place and noun-phrase extraction uses spaCy and its `en_core_web_sm` model (Explosion; MIT).

## Citations

- Pang, B. & Lee, L. (2004). A Sentimental Education: Sentiment Analysis Using Subjectivity Summarization Based on Minimum Cuts. *Proceedings of the ACL*. (Source: `movie_reviews/README`.)
- Pang, B. & Lee, L. (2005). Seeing stars: Exploiting class relationships for sentiment categorization with respect to rating scales. *Proceedings of the ACL*. (Source: `sentence_polarity/README.txt`.)
- Hutto, C. J. & Gilbert, E. E. (2014). VADER: A Parsimonious Rule-based Model for Sentiment Analysis of Social Media Text. *Eighth International Conference on Weblogs and Social Media (ICWSM-14)*. (Source: `nltk/sentiment/vader.py` docstring.)
- Bird, S., Klein, E. & Loper, E. (2009). *Natural Language Processing with Python*. O'Reilly. (NLTK.)

## Links (only those checked locally)

- Movie review data (Pang & Lee): http://www.cs.cornell.edu/people/pabo/movie-review-data/ (from both dataset READMEs)
- CC BY 4.0 license: http://creativecommons.org/licenses/by/4.0/ (from `sentence_polarity/README.txt`)
- NLTK data index: https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml (from `nltk/downloader.py`)

## Lyrics: notes for reviewers

- All four songs were typed by hand from the standard public-domain texts. No scan was checked, and no URL was verified, so no URL is recorded.
- "Amazing Grace" uses modernised spelling. "The Star-Spangled Banner" and "America the Beautiful" are printed with standard apostrophes. Each file lists its version in the `source.note` field of `data/corpus.json`.
- Open item: someone should compare the four files against a scan before the About page cites them as the 1779, 1814, 1911 and 1873 texts.
