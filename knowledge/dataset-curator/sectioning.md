# Splitting a review into sections

Sections make "sentiment by section" and "richness by section" possible. One function, `pipeline/sections.py::split`, is used by the build (both NLTK and spaCy paths) and by the browser (it's stdlib + nltk only, so it can ship with `nltk_features.py`).

## Rules
1. **Paragraphs first.** If the text has 2+ paragraphs (blank-line separated; NLTK has `blankline_tokenize`), each paragraph is a section. User-typed reviews and IMDB (`<br /><br />` → blank line) often have them.
2. **Otherwise equal chunks of sentences.** `k = min(5, max(1, n_sentences // 3))` contiguous chunks; sizes differ by at most one sentence (first chunks get the extra).
   - `movie_reviews` has no paragraphs (one sentence per line), so it always uses rule 2. With 32 sentences per review on average (range 1–112, verified), that gives 5 parts of ~6 sentences.
3. Labels: "Part 1", "Part 2", ... (or "Paragraph 1" for rule 1).

## Output per section
`{"index", "label", "sentence_indexes": [..], "char_start", "char_end"}`.

## Edge cases
| Input | Result |
|---|---|
| 1–2 sentences | 1 section |
| Very long paragraph among short ones | Keep it whole (paragraphs are the author's structure) |
| Empty or whitespace | `ValueError("Empty review")` |
| Over 20,000 characters (browser) | `ValueError("Review too long")` |

## Why not fixed token windows?
Sentences are VADER's scoring unit, and sections must contain whole sentences so the section score is the mean of its sentences.

## Sources
- https://www.nltk.org/api/nltk.tokenize.html (`sent_tokenize`, `blankline_tokenize`)
- `docs/01-nltk.md` (section design from the research phase)
