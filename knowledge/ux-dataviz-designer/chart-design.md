# Chart design for the Review Analyzer

## Which chart for which question
| Question the reader has | Chart | Spec |
|---|---|---|
| How does the tone change through the review? | Line (or bars) of section `compound_mean` | x: Part 1..n; y fixed **-1 to 1**; zero line; light band from -0.05 to 0.05 labelled "neutral"; points labelled with the value on hover |
| Which sentences drove it? | Text with each sentence highlighted by tone | background tint by compound; number shown on focus/hover; legend |
| How varied is the vocabulary in each part? | Bars of section MATTR | y 0–1; a reference line for the corpus average |
| Which words and phrases stand out? | Horizontal bar list, top 10–15 | sorted by count; numbers at bar ends |
| Who and where is mentioned? | Grouped chips: People / Places / Groups / Works | count badge; "possible" style for low-confidence labels (Works) |
| How good is the model? (About) | Confusion matrix table + accuracy numbers | plain table, not a heatmap |

## Scales and honesty
- Fix the sentiment axis at -1..1 everywhere so charts are comparable between reviews.
- Never truncate bar axes (start at 0).
- Show n (number of sentences per part) in the tooltip; small parts are noisy.

## Color
- Diverging palette for tone: negative / neutral / positive. The three colors must also differ in lightness so they read in grayscale and for color-blind viewers.
- Define as CSS tokens (`--neg`, `--neu`, `--pos`, `--ink`, `--surface`) with light and dark values; charts read the tokens.
- Non-text contrast: chart lines and bars ≥ 3:1 against the background (WCAG 1.4.11).
- Meaning never by color alone: add the number and a word label.

## Chart.js mapping (for frontend-engineer)
- Tone line: `type: "line"`, `tension: 0.2`, `segment.borderColor` by sign, `scales.y.min = -1, max = 1`.
- Bars: `type: "bar"`, `indexAxis: "y"` for ranked lists.
- Containers fixed height (240 px desktop, 200 px mobile), `maintainAspectRatio: false`.

## Sources
- https://www.chartjs.org/docs/latest/charts/line.html (tension, fill, segment)
- https://www.chartjs.org/docs/latest/general/colors.html
- https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- https://www.w3.org/WAI/WCAG22/quickref/
