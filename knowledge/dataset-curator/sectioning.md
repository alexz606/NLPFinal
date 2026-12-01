# Splitting a text into sections

Sections make "sentiment by section" and "richness by section" possible. One module, `pipeline/sections.py` (owner **nltk-expert**, reviewed by dataset-curator), is used by the build (NLTK and spaCy paths) and by the browser (stdlib + nltk only, shipped to `site/py/pipeline/`). Spec: `docs/plan.md` §3.1.

## API
- `normalize(text)`: `\r\n`/`\r` → `\n`; strip trailing spaces per line; 3+ newlines → 2; strip ends. Idempotent. `load_library` applies it.
- `split(text, kind)`: `text` must already be normalized; offsets index into it. Empty text → `[]`.

## Rules
Blocks = text split on `"\n\n"`. Units: `speech`/`review` = Punkt sentences per block (`PunktTokenizer("english").span_tokenize`); `lyrics` = non-empty lines.
1. **2+ blocks** → one section per block: `rule "stanzas"`, label "Stanza N" (lyrics); `rule "paragraphs"`, label "Paragraph N" (speech, review).
2. **1 block** → `k = min(5, max(1, n_units // 3))` contiguous chunks; the first `n_units % k` chunks get one extra unit. `rule "equal_chunks"`, label "Part N".

| Text type | Usual result |
|---|---|
| Inaugural speech | Paragraphs (e.g. Kennedy 27 sections) |
| Song | Stanzas |
| Sample review (detokenized lines joined by spaces = one paragraph) | Up to 5 equal parts |
| User text | Paragraphs or stanzas if it has blank lines, else parts |

## Output per section
`{"index", "label", "rule", "char_start", "char_end", "sentences": [{"index", "char_start", "char_end", "text"}]}`. Sentence indexes are global, 0-based, in text order. Invariant: `text[char_start:char_end] == text` for sections and sentences.

## Edge cases
| Input | Result |
|---|---|
| Empty or whitespace | `split` → `[]`; `analyze` raises `ValueError("empty")` when no alphabetic word remains |
| Over 20,000 characters (browser) | client and worker reject with `too_long`; `analyze(..., max_chars=N)` raises `ValueError("Text too long: ...")` |
| Very long paragraph among short ones | Kept whole (paragraphs are the author's structure) |

## Why whole sentences?
Sentences are VADER's scoring unit, and a section score is the mean of its sentences.

## Sources
- https://www.nltk.org/api/nltk.tokenize.punkt.html
- `pipeline/sections.py`, `tests/test_sections.py`, `docs/plan.md` §3.1
