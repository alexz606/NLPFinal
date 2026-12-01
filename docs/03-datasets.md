# 03 — Datasets: a free public review dataset, plus public-domain speeches and lyrics

The app needs two kinds of data:
1. **Labelled review data** to *evaluate* the sentiment component (VADER) and report accuracy. This is the "review dataset".
2. **Public-domain texts** (speeches and lyrics) that the app actually analyzes.

---

## Part A — Review dataset for evaluating sentiment

### ✅ Recommended primary: NLTK `movie_reviews` (Pang & Lee, "polarity dataset v2.0")
- **2,000** full-length IMDb movie reviews, 1,000 positive and 1,000 negative, labelled from the review's star rating.
- Free; distributed by NLTK through `nltk.download("movie_reviews")` (~4 MB zipped). Pang & Lee have published it for research use since 2004.
- **Why it's the best fit:** it's already in NLTK (one line to load, no account or API key), small enough to evaluate in seconds at build time, and widely cited, so results are comparable with published work.
- **Our verified baseline:** VADER whole-document accuracy is **0.635**. Mean of per-sentence compound (threshold 0.1) gives **0.679**, which supports the per-sentence/per-section design.
- Citation: Pang, B. & Lee, L. (2004). *A Sentimental Education: Sentiment Analysis Using Subjectivity Summarization Based on Minimum Cuts.* ACL.

### ✅ Recommended secondary (sentence-level): NLTK `sentence_polarity` (Pang & Lee 2005, "rt-polaritydata")
- **10,662** short review *snippets* from Rotten Tomatoes (5,331 positive / 5,331 negative).
- Matches our **sentence-level** scoring unit. `nltk.download("sentence_polarity")`.
- **Our verified baseline:** VADER accuracy **0.612** (compound ≥ 0 → positive).
- Citation: Pang, B. & Lee, L. (2005). *Seeing stars: Exploiting class relationships for sentiment categorization with respect to rating scales.* ACL.

### Larger optional benchmark: IMDB Large Movie Review Dataset (Maas et al., 2011)
- **50,000** reviews (25k train / 25k test, balanced) plus 50k unlabelled. Download about 84 MB.
- Source: https://ai.stanford.edu/~amaas/data/sentiment/. Also on Hugging Face as `stanfordnlp/imdb`. The HF card lists license "other". The dataset is distributed for research use and the paper should be cited.
- Use it only for an extended evaluation run *offline* (not in the Netlify build): it's big and adds nothing visible in the UI.
- Citation: Maas, A. et al. (2011). *Learning Word Vectors for Sentiment Analysis.* ACL.

### Other options (not recommended as primary)
| Dataset | Size | Why not primary |
|---|---|---|
| Yelp Polarity (`fancyzhx/yelp_polarity`, Zhang et al. 2015) | 598k | Large. Review text is governed by Yelp's dataset terms, so license is unclear for redistribution. |
| Amazon Polarity (`fancyzhx/amazon_polarity`) | 4M | Very large; license unclear |
| SST-2 (`stanfordnlp/sst2`) | 67k sentences | Good sentence-level set, but HF lists the license as "Unknown" |
| VADER's own ground-truth sets (tweets, movie snippets, Amazon reviews, NYT editorials) | ~4k–10k each | In the `cjhutto/vaderSentiment` repo (MIT). Good for checking we reproduce the paper's numbers, but it's VADER's own tuning data, so the evaluation would be biased. |
| Lyrics-emotion sets (MoodyLyrics, Edmonds Dance, MERGE) | 1–3k songs | Mostly copyrighted lyrics, gated access or link-only. Lyrics copyright makes free, open lyric datasets rare (as several papers note). |

**Decision:** evaluate on `movie_reviews` (document-level) and `sentence_polarity` (sentence-level), both via NLTK. Put an "About the sentiment model" panel in the app showing those two accuracy numbers.

---

## Part B — Public-domain texts to analyze

### Speeches (easiest, and bundled in NLTK)
| Source | What | Public-domain basis |
|---|---|---|
| **NLTK `inaugural`** | **60** US presidential inaugural addresses, `1789-Washington.txt` … `2025-Trump.txt` (verified) | Speeches by US federal officials in their official role are US-government works, which are not copyrightable (17 U.S.C. § 105) |
| **NLTK `state_union`** | **65** State of the Union addresses, `1945-Truman.txt` … `2006-GWBush.txt` (verified) | Same, US government works |
| Project Gutenberg | Historical speeches, e.g., Lincoln's Gettysburg Address, Frederick Douglass, Patrick Henry, Susan B. Anthony | Pre-1931 works are US public domain. Remove the Gutenberg header and license boilerplate before analysis. |
| Library of Congress / National Archives | Transcripts of historical speeches | Mostly government works or pre-1931 |

⚠️ **Not public domain:** Dr. King's "I Have a Dream" (copyright held by the King estate). Many 20th-century private speeches are also under copyright. Only include **government officials' official speeches** or **pre-1931** texts.

### Lyrics (be careful: most lyrics are copyrighted)
In the US, works **published in 1930 or earlier** are public domain as of 2026 (1930 works entered on 2026-01-01; 1931 works enter on 2027-01-01). Safe sources:
- **Traditional and folk songs**, e.g., "Amazing Grace" (1779), "Auld Lang Syne", "Home on the Range", "Swing Low, Sweet Chariot", "Oh! Susanna" and "Camptown Races" (Stephen Foster), "The Star-Spangled Banner" (1814), "America the Beautiful" (1895/1910), "Take Me Out to the Ball Game" (1908), "Shenandoah", "Danny Boy" (1913).
- **Project Gutenberg** song collections and hymnals (search "songs", "hymns", "ballads", e.g., Child Ballads), plus poetry that reads like lyrics, such as `blake-poems.txt` and `whitman-leaves.txt` in NLTK's `gutenberg` corpus (verified present).
- **Library of Congress**: *National Jukebox* and *Sheet music* collections (pre-1931 items).

❌ Don't scrape Genius/AZLyrics or use modern song lyrics. Even for a class project, the deployed Netlify site is a public redistribution.

### Recommended starter corpus (checked into the repo as `.txt` plus a `corpus.json` manifest)
- 6 inaugurals spread over time: Washington 1789, Lincoln 1861 and 1865, FDR 1933, JFK 1961, Obama 2009, plus the most recent one. Pulled from the NLTK `inaugural` corpus at build time.
- 2 more historical speeches from Gutenberg (e.g., Gettysburg Address, Douglass's "What to the Slave Is the Fourth of July?" 1852).
- 6–8 public-domain songs (folk, hymns, anthems, pre-1931 popular songs), with stanzas separated by blank lines and the chorus marked.
- Manifest fields: `id, title, author, year, type (speech|lyrics), source_url, license_note`.

## Sources
- NLTK data index: https://www.nltk.org/nltk_data/
- Pang & Lee data page: https://www.cs.cornell.edu/people/pabo/movie-review-data/
- IMDB / Maas et al.: https://ai.stanford.edu/~amaas/data/sentiment/ and https://huggingface.co/datasets/stanfordnlp/imdb
- Yelp polarity: https://huggingface.co/datasets/fancyzhx/yelp_polarity · Amazon polarity: https://huggingface.co/datasets/fancyzhx/amazon_polarity · SST-2: https://huggingface.co/datasets/stanfordnlp/sst2
- VADER ground truth: https://github.com/cjhutto/vaderSentiment
- MoodyLyrics (Çano & Morisio 2017): https://iris.polito.it/retrieve/handle/11583/2664710/154235 · MERGE: https://arxiv.org/html/2407.06060v3 · Lyrics-dataset scarcity: https://arxiv.org/html/2410.05778v1
- 17 U.S.C. § 105 (US government works): https://www.law.cornell.edu/uscode/text/17/105
- Copyright term / public domain day: https://web.law.duke.edu/cspd/publicdomainday/
- Project Gutenberg: https://www.gutenberg.org/ · Library of Congress National Jukebox: https://www.loc.gov/collections/national-jukebox/
