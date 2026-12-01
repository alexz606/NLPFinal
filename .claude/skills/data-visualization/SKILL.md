---
name: data-visualization
description: "Charts for the analyzer with Chart.js: sentiment by section, richness by section, top words, entity counts; colors and responsive containers. Use when designing or coding a chart."
user-invocable: false
---

# Data visualization

- Sentiment by section: bar chart (`docs/design/ui-spec.md`), y-axis fixed at -1..1, diverging colors, zero line visible, neutral band between -0.05 and 0.05.
- Richness by section: bar chart of MATTR, y from 0 to 1.
- Top words / noun phrases / entities: horizontal bar charts or ranked lists, max 15 items.
- Color: diverging scale for sentiment (negative, neutral, positive) that also works in dark mode; never rely on color alone (add labels or patterns).
- Chart.js: load a pinned version from the CDN, give each canvas its own sized container (`position: relative`), set `responsive: true`.
- Every chart gets `role="img"`, an `aria-label` summary, and a `<table>` with the same numbers in the same container; if `window.Chart` is missing, render the table only.

## Deeper reference
- [`knowledge/ux-dataviz-designer/chart-design.md`](../../../knowledge/ux-dataviz-designer/chart-design.md)
- [`knowledge/frontend-engineer/chartjs.md`](../../../knowledge/frontend-engineer/chartjs.md)

## Sources
- https://www.chartjs.org/docs/latest/
- https://www.chartjs.org/docs/latest/general/accessibility.html
