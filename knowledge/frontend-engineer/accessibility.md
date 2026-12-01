# Accessibility in the frontend

Full design rules: `../ux-dataviz-designer/accessibility-contrast.md`. Implementation checklist:

## Structure (MDN › HTML: A good basis for accessibility)
- Use semantic elements: `<header>`, `<nav>`, `<main>`, `<section>` with headings in order (`h1` → `h2` → `h3`).
- Real `<button>` for actions, `<a href="#/text/<id>">` for navigation, `<label for>` for the textarea and the kind selector.
- Every image-like element has a text alternative.

## Live updates (MDN › ARIA live regions)
- "Normally, only `aria-live="polite"` is used." The screen reader waits for a pause before announcing.
- Pyodide progress and "Analysis complete" go in `<div role="status" aria-live="polite">` (MDN: add a redundant `aria-live="polite"` with `role="status"` for compatibility).
- Set `aria-busy="true"` on the results region while analyzing.

## Charts
- `<canvas role="img" aria-label="Tone by part: starts positive (0.42), dips negative in part 3 (-0.31), ends neutral.">`
- Directly after: a `<details><summary>Show data</summary><table>...</table></details>` with the same numbers.
- Sentiment colors never stand alone; show the number and a word (Positive/Neutral/Negative).

## Keyboard and focus
- All controls reachable by Tab; visible `:focus-visible` outline.
- After navigation, move focus to the new view's `<h1>` (`tabindex="-1"`, then `.focus()`).

## Test
`@axe-core/playwright` scan on every view must report zero violations (QA owns the test).

## Sources
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- https://www.chartjs.org/docs/latest/general/accessibility.html
