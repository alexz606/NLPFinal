# Felix (frontend-engineer) memory

## Gotchas
- Tooltips: a `click` handler that toggles `hidden` fights the focus/hover handler (focus shows, click hides), so taps never open the tip. Click/tap must only show. Tip box is `position: fixed`, placed from the button rect and clamped to the viewport, so `.table-scroll` cannot clip it. Esc is a `document` listener only while the tip is open. Pass a plain `name` to `tip()` for the aria-label, not the visible label.
- Chart.js: axis tick labels round (0.25 shows 0.3) unless a `ticks.callback` formats them; a long rotated y title clips in a 200-240 px chart, so use a two-line array title at 12 px. Draw canvas overlays (neutral label) in `afterDatasetsDraw`, and skip them when a bar overlaps.

## Process
- Other agents edit e2e/*.test.mjs and commit WIP checkpoints while I work: re-read tests before judging failures; do not `git stash` in this shared tree.
- Worker sends the `module` stage twice (85% then 100%): progress bar uses max(current, pct). Length limit counts code points (`[...text].length`).
- Local check: `python3 -m http.server 8080 -d site`, Playwright from e2e/node_modules (launch() in e2e/helpers.mjs); CDN Chart.js does load in the sandbox.
