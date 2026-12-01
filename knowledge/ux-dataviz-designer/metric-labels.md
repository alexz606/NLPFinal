# Plain-language labels for every metric

| Internal name | UI label | One-line tooltip |
|---|---|---|
| `compound` / `compound_mean` | **Tone** (−1 to +1) | "How positive or negative the words are, from −1 (very negative) to +1 (very positive), using the VADER word list." |
| sentiment label | Positive / Neutral / Negative | "Positive above +0.05, negative below −0.05." |
| `mattr50` | **Vocabulary variety** | "Share of different words in every 50-word stretch, averaged. Higher means less repetition." |
| `ttr` | Different-word ratio | "Different words divided by total words. Falls naturally in longer texts." |
| `hapax_ratio` | Words used once | "Share of the vocabulary that appears only once." |
| `lemma_types` | Distinct base words | "Different words after grouping forms like run/ran/running." |
| `tokens` | Words | — |
| people / places / groups / works | People · Places · Groups · Titles | "Found automatically by spaCy; may contain mistakes." |
| `noun_chunks` | Key phrases | "Noun phrases the review talks about most." |
| `collocations` | Word pairs | "Words that appear together more often than chance." |
| eval accuracy | How often the tone matches the reviewer's rating | "Checked on 2,000 labelled movie reviews." |

Rules:
- Always show the scale or range with a number (e.g. "Tone +0.42 (−1 to +1)").
- Use "about" for model-derived numbers in prose ("about 68% of reviews").
- A one-sentence "How this works" under each panel; link to the About page for details.

## Sources
- Metric definitions: `../evaluation-docs-analyst/lexical-richness.md`, `../nltk-expert/vader.md`
