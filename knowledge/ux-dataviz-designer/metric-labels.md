# Plain-language labels for every metric

| Internal name | UI label | One-line tooltip |
|---|---|---|
| `compound` / `compound_mean` | **Tone** (−1 to +1) | "How positive or negative the words are, from −1 (very negative) to +1 (very positive), using the VADER word list." |
| sentiment label | Positive / Neutral / Negative | "Positive above +0.05, negative below −0.05." |
| `mattr` (`mattr_window` 50, or n if shorter) | **Vocabulary variety** | "Share of different words in every 50-word stretch, averaged. Higher means less repetition." |
| `ttr` | Different-word ratio | "Different words divided by total words. Falls naturally in longer texts." |
| `hapax_ratio` | Words used once | "Share of the vocabulary that appears only once." |
| `root_ttr` | (detail table) | "Different words divided by the square root of total words." |
| `lemma_richness.n_lemma_types` | Distinct base words | "Different words after grouping forms like run/ran/running (spaCy lemmas, built texts only)." |
| `n_words` | Words | — |
| `top_words` / `section_top_words` | Top words | "Most frequent words, leaving out common words like 'the' and 'and'." |
| people / places / groups | People · Places · Groups | "Found automatically by spaCy; may contain mistakes." |
| `noun_phrases` | Key phrases | "Noun phrases the text uses most." |
| `aspects` | Described things | "Nouns and the adjectives used to describe them, e.g. 'amazing grace'." |
| `collocations` | Word pairs | "Words that appear together, inside one sentence, more often than chance." |
| eval accuracy | How often the tone matches the reviewer's rating | "Checked on 200 labelled movie reviews (a seeded sample)." |

The full, final label/tooltip table is in `docs/design/ui-spec.md`; it wins over this note.

Rules:
- Always show the scale or range with a number (e.g. "Tone +0.42 (−1 to +1)").
- Use "about" for model-derived numbers in prose ("about 68% of reviews").
- A one-sentence "How this works" under each panel; link to the About page for details.

## Sources
- Metric definitions: `../evaluation-docs-analyst/lexical-richness.md`, `../nltk-expert/vader.md`
