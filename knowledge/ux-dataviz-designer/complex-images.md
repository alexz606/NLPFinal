# Text alternatives for charts (W3C WAI Images Tutorial › Complex images)

Charts are "complex images": "a two-part text alternative is required. The first part is the short description to identify the image and, where appropriate, indicate the location of the long description. The second part is the long description – a textual representation of the essential information conveyed by the image."

## Our pattern
1. **Short description** on the canvas: `role="img"` + `aria-label="Tone by section, bar chart. Details in the table below."` (Chart.js docs show this `role`/`aria-label` approach.)
2. **Long description**: a generated summary sentence plus a data table:
   - Sentence: "The speech starts positive (+0.42), turns negative in paragraph 3 (−0.31) and ends neutral (+0.02)."
   - Table with the same numbers in the chart container: Section · Sentences · Tone.

## Summary sentence rules (for frontend-engineer to generate)
- Mention the start, the lowest point, the highest point and the end.
- Use the same words as the UI labels (Tone, Positive/Neutral/Negative).
- Round to 2 decimals.

## Sources
- https://www.w3.org/WAI/tutorials/images/complex/
- https://www.chartjs.org/docs/latest/general/accessibility.html
