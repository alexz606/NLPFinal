# Review: frontend implementation (`site/`) against `docs/design/ui-spec.md`

Reviewer: Uma (ux-dataviz-designer). Read-only review; no site file was edited. Method: read every file in `site/` (index.html, app.js, styles.css, lib/*, views/*) and looked at screenshots `analyze-result.png`, `grace-dark.png`, `grace-mobile.png`. I did not look at library.png, about.png, resources.png or text-*.png, so findings about those views come from the code only. No contrast ratios were re-measured; the CSS tokens match spec section 3.1 exactly (checked by reading).

Overall: the build follows the spec closely. Source badges, tone encoding (color + glyph + word + number), hatch and dot patterns, tables inside `<details>`, summaries, `aria-label`s, empty and error copy, and the Resources links in both header and footer are all in place. Findings below are the gaps.

## Blocking

None. Nothing makes a view unusable or breaks a hard rule (no color-only meaning, textContent only, badges present).

## Should-fix

1. **Variety chart y-axis title is clipped.** `site/lib/charts.js`, `varietyChartConfig`, `scales.y.title.text`. The 55-character title does not fit a 240 px chart when rotated (visible in analyze-result.png: "cabulary variety (0 repeats a lot, 1 neve"). Fix: use a two-line array `text: ["Vocabulary variety", "(0 repeats a lot, 1 never)"]` and set `font: { size: 12 }`, or shorten to `"Variety (0 to 1)"`. The full plain-language explanation is already in the panel note and tooltip. Same check for the tone title `Tone (−1 to +1)`, which fits.

2. **Variety y-axis ticks read 0.3 and 0.8 instead of 0.25 and 0.75.** `charts.js`, `varietyChartConfig`, `scales.y.ticks`. Chart.js rounds the labels, which misstates the scale. Fix: `ticks: { stepSize: 0.25, callback: (v) => v.toFixed(2).replace(/0$/, "") }` giving 0, 0.25, 0.5, 0.75, 1; or use `stepSize: 0.2`.

3. **"neutral" band label is hidden behind bars and clipped.** `charts.js`, `neutralBand`. It is drawn in `beforeDatasetsDraw` at the right end, so any bar in the last part covers it (dark and mobile screenshots show "tral" / "neutral" half covered). Its surface-colored backing rect also cuts into bars. Fix: draw in `afterDatasetsDraw`, at the LEFT end inside the plot (`textAlign: "left"`, `chartArea.left + 4`), without the backing rect when no bar sits under it; or drop the canvas label and rely on the legend line, which already says "Neutral (between −0.05 and +0.05)".

4. **Tooltip `?` buttons toggle themselves off on click or tap.** `site/lib/dom.js`, `tip()`. Hover or focus shows the tip, then the `click` handler flips `hidden`, so a mouse click or a touch tap hides it again. On a phone (no hover) the tooltips are effectively unreachable, which defeats the tooltip copy. Fix: remove the click handler (focus already shows it) or make click only `show()`; keep it open on touch until blur or Esc.

5. **Tooltips are not dismissible by Esc on hover, and can be clipped or run off screen.** `dom.js`, `tip()` and `styles.css`.
   - (a) WCAG 1.4.13: the Esc listener is on the wrapper, so it only works when the button has focus. Add a `document` keydown listener while the tip is visible.
   - (b) Tips inside `.table-scroll` (About table headers: Cut-off, Accuracy, Precision, Recall, F1) are clipped by the scroll container's overflow. Fix: render the tip box with `position: fixed` computed from the button's `getBoundingClientRect()`, or place tips outside the scroll region.
   - (c) On a 390 px screen the tip of a right-column stat tile (`Overall tone`) extends past the viewport edge. Fix: `.stat:nth-child(even) .tip-box { left: auto; right: 0; }`, or clamp inside the viewport with `max-width: min(32ch, calc(100vw - 32px))`.

6. **Analyze: warm-up failure leaves a stuck status.** `site/views/analyze.js`, `warm()`. If `warmUp` rejects, only `warmed = false` is set: the status still says "Getting ready…" and the progress bar stays visible until the user submits. Fix: in the rejection handler call `progress.hidden = true` and `setStatus("The analyzer couldn't be downloaded yet. It will try again when you press Analyze.")`.

## Nits

1. `charts.js` varietyChartConfig: the "Whole text" dashed line is a one-point line when there is one part (analyze-result.png shows no dashed line, yet the legend promises it). Fix: when `rows.length === 1`, draw the reference as a `scales.y` annotation plugin, or drop the legend entry.
2. `panels.js` `summaryTiles`: tip button `aria-label` becomes "What is Overall tone (−1 to +1)?". Pass a plain name ("overall tone") to `tip()` separately from the visible label.
3. `panels.js` `spacyUnavailablePanel`: opens with "Not available for your own text." and then repeats the point in the plan sentence. Keep only the plan sentence plus the Library link.
4. `views/about.js`: headline counts use `rowSums[1]` as positive and `rowSums[0]` as negative; this assumes label order `[neg, pos]`. Use `head.confusion.labels.indexOf("pos")`.
5. `styles.css`: `h3:focus { outline: none }` removes the only indicator after "Jump to Part N". Sighted keyboard users lose their place. Fix: `.reading h3:focus { outline: 2px dashed var(--focus); outline-offset: 4px; }` (programmatic focus only matters here).
6. `panels.js` entities panel has no `data-testid` on the panel root, only on the columns. This matches the spec; mention only for QA.
7. Dark mode tone chart: the zero-line (`--ink-muted`) and band (`--band`) are subtle but readable; no change needed. Check the neutral band again after fix 3.

## Checks that passed

- Source badges: every result panel has a badge with its word, shape and the right source (tone, highlighted text, variety, top words, word pairs: NLTK; base words: spaCy + NLTK; entities, key phrases, aspects, unavailable panel: spaCy). Library cards carry mini badges. The About eval panel carries NLTK. Legend sentence is on Library and Text pages. The parts table puts the badges in the column-group header. The "Where this text comes from" panel is intentionally un-badged, as in the spec.
- Resources: linked from the header (`nav-resources`) and from the footer twice (Resources, Data credits); external links open in a new tab with hidden "(opens in a new tab)" text.
- Labels and tooltips: copy matches spec section 7 (Vocabulary variety, Different words, Overall tone with scale, "Words used once"). No jargon headline; VADER and "lemma" appear only in notes. "Distinct base words" is used instead of "lemma".
- Chart specs: tone chart fixed at −1..1 with a zero line, `minBarLength` 3, per-bar color, tooltips with glyph, word, number, shares and short-part warning; variety chart 0..1 with hatch for short parts and a dashed whole-text line; top words 15 max with outside value labels; `role="img"` and `aria-label`, summary sentence and a table in `<details>` on every chart; fallback notice when Chart.js is missing; charts rebuild on color-scheme change.
- States: loading (`role="status"`, skeletons), error with Retry and local-server hint, empty copy for each panel, 404 `not-found`, Analyze error codes with "Error:" and "!" so it is not color-only, `aria-invalid` and `aria-describedby` on the textarea.

## The frontend's listed deviations

- **warmUp when the Analyze view opens (not on textarea focus).** Accept. The spec's rule was "never on page load so Library visitors do not download the runtime". Opening Analyze is an explicit choice, and starting the download then gives better time-to-result. Condition: a visitor who lands directly on `#/analyze` downloads immediately, which is also what they asked for. Fix 6 above (stuck status on failure) applies. Update ui-spec section 5.3 to match when someone next edits it (not done by me, review only).
- **No focus move to the `<h1>` on first load.** Accept. On a fresh page load the browser and screen reader already announce the title, and `document.title` is still set; moving focus would skip past the skip link and header. Focus does move on later route changes, which is what the spec needed.
- **About: eval panel placed after the "evaluation" prose section** (`about.json` has `id: "evaluation"`; fallback appends at the end). Accept. It is better than a block at the top because the reader reads the explanation first and then the numbers. If `about.json` fails to load, the error block plus the eval panel still show.

## Handoff

- **Done:** review written to this file.
- **Contract changes:** none.
- **How to verify the fixes:** open `site/index.html#/text/song-amazing-grace` via a local server (`python3 -m http.server -d site 8000`); check the variety chart y-title and ticks, the neutral label in dark mode, and tap a `?` on a 390 px viewport.
- **Open questions:** should the whole-text reference line become an annotation for one-part texts (nit 1), or just be dropped?
- **Next owner:** frontend-engineer for the should-fix items; qa-test-engineer to add checks for tooltip tap behavior and the axis title.
