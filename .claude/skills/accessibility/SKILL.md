---
name: accessibility
description: "Accessibility for the static site and its charts: semantic HTML, keyboard use, WCAG contrast, ARIA live regions, text alternatives for charts, axe checks. Use when building or reviewing any UI."
user-invocable: false
---

# Accessibility

- WCAG 2.2 contrast: 4.5:1 for normal text, 3:1 for large text and for chart lines/bars against their background.
- Semantic elements: `<header> <nav> <main> <section> <h1..h3>`, real `<button>`s and `<label>`s.
- Charts are complex images: a short `aria-label` plus a long description (a data table or summary sentence).
- Pyodide loading/progress text goes in a `role="status"` region (`aria-live="polite"`).
- Everything works with keyboard only; visible focus outline.
- Automated check: `@axe-core/playwright` with zero violations on every view.

## Deeper reference
- [`knowledge/ux-dataviz-designer/accessibility-contrast.md`](../../../knowledge/ux-dataviz-designer/accessibility-contrast.md)
- [`knowledge/qa-test-engineer/axe-accessibility.md`](../../../knowledge/qa-test-engineer/axe-accessibility.md)

## Sources
- https://www.w3.org/WAI/WCAG22/quickref/
- https://www.w3.org/WAI/tutorials/images/complex/
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
