---
name: text-sectioning
description: "Rules for splitting a speech, song or review into sections (paragraphs, stanzas, or N equal sentence chunks) so sentiment and richness can be shown per section. Use when defining, implementing or testing sections."
user-invocable: false
---

# Text sectioning

- One module owns sectioning: `pipeline/sections.py` (owner nltk-expert, reviewed by dataset-curator): `normalize(text)` then `split(text, kind)`. NLTK, spaCy (`extract(doc, sections)`) and the browser all use its output, so section indexes match.
- Blocks = normalized text split on `"\n\n"`. Units: `speech`/`review` = Punkt sentences per block (`PunktTokenizer("english").span_tokenize`); `lyrics` = non-empty lines.
- Rule 1: 2+ blocks → one section per block: `rule "stanzas"` ("Stanza N") for lyrics, `"paragraphs"` ("Paragraph N") otherwise.
- Rule 2: 1 block → `k = min(5, max(1, n_units // 3))` contiguous chunks, the first `n_units % k` get one extra unit; `rule "equal_chunks"`, "Part N". Sample reviews are one paragraph (detokenized lines joined by spaces), so they use Rule 2.
- Each section: `index, label, rule, char_start, char_end, sentences[{index, char_start, char_end, text}]`; sentence indexes are global and 0-based. Invariant: `text[char_start:char_end] == text` for sections and sentences. Empty text → `[]`.
- Deterministic and stdlib + nltk only (it ships to Pyodide).

## Deeper reference
- [`knowledge/dataset-curator/sectioning.md`](../../../knowledge/dataset-curator/sectioning.md)

## Sources
- docs/plan.md (section 3.1)
- https://www.nltk.org/api/nltk.tokenize.punkt.html
