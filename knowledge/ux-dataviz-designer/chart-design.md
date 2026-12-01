# Chart design for the Speech & Lyrics Analyzer

## Which chart for which question
| Question the reader has | Chart | Spec |
|---|---|---|
| How does the tone change through the text? | Bars of section `compound_mean` (as built) | x: Paragraph / Stanza / Part 1..n; y fixed **-1 to 1**; diverging colors; zero line; band from -0.05 to 0.05 labelled "neutral" |
| Which sentences drove it? | Text with each sentence highlighted by tone | background tint by compound; number shown on focus/hover; legend |
| How varied is the vocabulary in each section? | Bars (or line) of section MATTR | y 0–1 |
| Which words and phrases stand out? | Horizontal bar list, top 10–15 | sorted by count; numbers at bar ends |
| Who and where is mentioned? | Lists: People / Places / Groups (spaCy) | count badge; "found automatically; may contain mistakes"; empty state per group |
| What is described, and how? | Aspects list ("amazing grace") and noun phrases (spaCy) | count; modifiers |
| How good is the model? (About) | Confusion matrix table + accuracy numbers | plain table, not a heatmap |

## Scales and honesty
- Fix the sentiment axis at -1..1 everywhere so charts are comparable between texts (a 4-stanza song and a 36-paragraph speech).
- Every panel shows its NLTK / spaCy / spaCy + NLTK badge as text, not only color.
- Never truncate bar axes (start at 0).
- Show n (number of sentences per part) in the tooltip; small parts are noisy.

## Color
- Diverging palette for tone: negative / neutral / positive. The three colors must also differ in lightness so they read in grayscale and for color-blind viewers.
- Define as CSS tokens (`--neg`, `--neu`, `--pos`, `--ink`, `--surface`) with light and dark values; charts read the tokens.
- Non-text contrast: chart lines and bars ≥ 3:1 against the background (WCAG 1.4.11).
- Meaning never by color alone: add the number and a word label.

## Chart.js mapping (for frontend-engineer)
- Tone bars: `type: "bar"`, bar color by sign from CSS tokens, `scales.y.min = -1, max = 1`.
- Each chart container also holds a `<table>` with the same numbers; if Chart.js is missing, only the table renders.
- Bars: `type: "bar"`, `indexAxis: "y"` for ranked lists.
- Containers fixed height (240 px desktop, 200 px mobile), `maintainAspectRatio: false`.

## Sources
- https://www.chartjs.org/docs/latest/charts/line.html (tension, fill, segment)
- https://www.chartjs.org/docs/latest/general/colors.html
- https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- https://www.w3.org/WAI/WCAG22/quickref/
