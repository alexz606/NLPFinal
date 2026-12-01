# Chart.js essentials (chartjs.org docs)

## Setup (Getting started)
```html
<div class="chart-box"><canvas id="sentimentChart"></canvas></div>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.6.1/dist/chart.umd.min.js" defer></script>
<script type="module" src="app.js"></script>
```
As built: the UMD script with `defer`, before the module. `lib/charts.js` renders only the data table if `window.Chart` is missing (CDN blocked or offline).
The docs' quick start uses `https://cdn.jsdelivr.net/npm/chart.js` (latest); **pin an exact version** in production. As an ES module: `import { Chart } from "https://cdn.jsdelivr.net/npm/chart.js@4.6.1/+esm"` or register only the needed components.

```js
new Chart(document.getElementById("sentimentChart"), {
  type: "line",
  data: { labels: ["Part 1", "Part 2"], datasets: [{ label: "Tone", data: [0.4, -0.2], tension: 0.2, fill: false }] },
  options: { responsive: true, maintainAspectRatio: false,
             scales: { y: { min: -1, max: 1 } }, animation: false }
});
```

## Responsive (Configuration › Responsive Charts)
- The canvas render size can't be relative. Chart.js resizes when its **container** changes, so give each canvas "a dedicated container" (`position: relative; height: 240px`).
- Don't style the canvas itself with relative sizes ("the canvas continually shrinks").
- `responsive: true` (default), `maintainAspectRatio: true` (default). Set it to `false` when the container has a fixed height.

## Line chart options (Charts › Line)
`tension` (curve smoothness, `0` = straight), `fill` (`false`, `"origin"`, ...), `segment` (style segments by value, e.g. color negative parts differently), `spanGaps`.

## Bar charts
`type: "bar"`, `indexAxis: "y"` for horizontal bars (top words, entity counts).

## Accessibility (General › Accessibility)
> "Chart.js charts are rendered on user provided `canvas` elements. Thus, it is up to the user to create the `canvas` element in a way that is accessible."
- Add `role="img"` and `aria-label="..."` to the canvas, or put fallback content between `<canvas>` and `</canvas>`.
- We add both: an aria-label summary plus a visually hidden data table (see `../ux-dataviz-designer/accessibility-contrast.md`).

## Performance (General › Performance)
- Provide data in the internal format and set `parsing: false`; `normalized: true` when indices are unique and sorted.
- Disable animations for instant render; decimation only matters for large line datasets (ours are ≤ 112 points).

## Colors (General › Colors)
Pass explicit colors per dataset from CSS variables (`getComputedStyle(document.documentElement).getPropertyValue("--pos")`) so light/dark themes work. Re-create or `update()` charts when the theme changes.

## Sources
- https://www.chartjs.org/docs/latest/getting-started/
- https://www.chartjs.org/docs/latest/configuration/responsive.html
- https://www.chartjs.org/docs/latest/charts/line.html, https://www.chartjs.org/docs/latest/charts/bar.html
- https://www.chartjs.org/docs/latest/general/accessibility.html
- https://www.chartjs.org/docs/latest/general/performance.html
- https://www.chartjs.org/docs/latest/general/colors.html
