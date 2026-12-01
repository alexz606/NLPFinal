# Review of `docs/design/ui-spec.md` by the frontend engineer (Felix)

Scope: read-only review of the spec after implementing it. Checked against `site/` and `tests/fixtures/site_data/`. `site/data/eval.json` is not present in this checkout, so eval numbers come from the fixture (headline `reviews_sample_sentence_mean`, accuracy 0.675). Reviewed from code reading only; I did not run the site or axe for this review.

## Blocking

**B1. Section 5.4: eval example numbers are presented as copy, but the real eval differs.**
The wireframe shows "About 68% right", 63.5% / 67.5% rows, and a confusion matrix of 59/41/24/76 with the caption "59 + 76 = 135 of 200". These match the test fixture exactly. They do not match the real eval run (about 66%). Section 5.4 does say "never hard-code numbers", but the wireframe reads like canonical copy, and the same figures reappear in 2.2 and 7.x.
Change: mark every number in the 5.4 wireframe as `<from eval.json>` or add the line "All numbers in this wireframe are placeholders from the test fixture." Also say the caption "(59 + 76 = 135 of 200)" is generated: `matrix[0][0] + matrix[1][1]` of `n`. Add to the testing notes that e2e must compare against `eval.json`, never against 68%.

**B2. Sections 4.1 vs 9: focus moves to the `<h1>` on every route change, but first load is unspecified.**
Section 4.1 says "on every route change move focus to the new view's `<h1>`". It never says what happens on the initial page load. If focus is moved on first load, the skip link (first tab stop, 9) is bypassed and keyboard users land past the nav. The implementation skips focus on first load (`app.js`, `initial`), set `document.title` only. That is a guess the spec should own.
Change: in 4.1 add "On first load (no prior route) do not move focus or scroll, so the skip link and nav stay the first Tab stops. Set `document.title` always. On later `hashchange`, move focus to the `<h1>`." Also state that the `<h1>` gets `tabindex="-1"` and that `<main tabindex="-1">` is the skip-link target (the skip link currently targets `#main`).

**B3. Section 5.3 and 8.4: `too_long` behaviour contradicts itself.**
5.3 says the counter turns to error style at more than 20,000 characters and "submit stays enabled so the client returns the `too_long` message". 8.4 says the same check happens client-side before calling the worker. 9 says `aria-invalid="true"` when empty or too long. It is unclear whether the counter itself is announced, and who owns the check (frontend or worker), which matters for the `too_long` message text "{n} characters".
Change: in 8.4 say "The frontend checks length and emptiness before posting to the worker; the worker repeats the check and may return the same codes." State the exact moment `aria-invalid` is set (on submit, cleared on next input).

## Should-fix

**S1. Section 10: testid gaps.** Items that the spec describes but gives no stable testid, which the e2e tests will need:
- the "Show all N" / "Show fewer" buttons (5.2 panels 7, 8, 9), and the "Show all 25 words" details;
- "Jump to Part N" buttons in Parts at a glance (panel 10), and the panel 10 table itself (`parts-table` is suggested);
- the "Highlight tone" and "Show scores" checkboxes (`toggle-highlight`, `toggle-scores`);
- the Retry button and the "Try again" button (8.1, 8.4);
- the "Which test?" select on About (suggest `confusion-select`);
- the "Use an example" button (5.3 says "no testid contract; optional", which leaves QA without a handle);
- the library cards' tone and variety lines;
- `sentence mix` bar.
Change: add a row per item to section 10 with a suggested name, and say whether it is part of the contract or optional.

**S2. Section 10 and 5.2 panel 7: `entities-*` testid placement is ambiguous.** 5.2 says "each data-testid on the column container"; 10 says "the three columns". Section 8.2 also describes an "all three empty" message above the columns, with no testid. It is unclear whether that message is inside or outside the columns.
Change: say the columns are the `div` that holds the `<h3>`, the list and the "Show all" button, and the "all empty" message is a sibling above them with `data-testid="entities-empty"`.

**S3. Section 5.1: Library card fields.** The spec says the card shows "27 parts" and "24 names found", and the "Reviews" card derives "Sample review" + "ID cv000_29590" from `id`/`title` by pattern. The real index uses `n_sections`, `n_entities`, `mattr`, `compound_mean`, `sentiment_label`, `label`, `group`. The spec points at plan 3 and 4 and never lists the index field names. The id-derivation rule is also fragile (ids look like `review-neg-cv000-29416`, the title looks like "Movie review neg/cv000_29416").
Change: list the exact `index.json` keys used by each card line, and give the regex or rule for reviews, or ask the build to emit a `display_title` and `subtitle`.

**S4. Section 5.1 vs 7.1: the library "Tone" label.** The card shows "Tone ▲ Positive +0.18" but 7.1 says the tone label is "Tone (−1 to +1)" everywhere. Principle 3 says the scale is shown everywhere. The card has no room for it, only the meter.
Change: say explicitly the card is the exception (the meter's end labels "−1" and "+1" carry the scale), and add the meter end labels to the wireframe as real text.

**S5. Section 6.1 vs 7.1: tone label thresholds.** 6.1 uses section labels from `sections[i].label`, 3.3 defines thresholds ±0.05 on compound. If the build labels a part with compound 0.05 exactly, or rounds differently from the frontend's 4 dp, bar colour and the displayed number can disagree (for example +0.05 shown while the bar is neutral).
Change: state that label always comes from the JSON `label` field, never recomputed by the frontend, and that display rounding (2 dp) may show +0.05 on a neutral part.

**S6. Section 3.1: dark tokens.** `:root[data-theme="dark"] { /* same values */ }` is a comment, not CSS, so the implementer has to duplicate the block. Also 3.2 admits the contrast numbers were hand-computed and never run.
Change: write the block out (or say "use a CSS class selector list `:root[data-theme="dark"], @media ...` through a shared custom-property file"), and have the QA axe run replace the table as the source of truth. Mark the unexecuted contrast table "unverified" in the heading until a script run is pasted.

**S7. Section 5.3: results and spaCy panels.** The lemma panel in live mode is "kept so layouts match" but it says "Not available" twice, in the standalone `spacy-unavailable` panel and in `lemma-richness`, and `spacy-unavailable` is shown both before and after results. That is three "not available" messages on one screen, which users find noisy.
Change: before analysis show only the one-line note in the intro; after results show one `spacy-unavailable` panel that also covers base words, and drop the separate `lemma-richness` unavailable panel (keep the testid on the combined panel or drop it from Analyze in section 10 and QA note 11).

**S8. Section 5.3: pre-warm trigger.** "Call `warmUp()` the first time the textarea gets focus" is good, but the focus on the textarea happens when the error path returns focus there (8.4), and the "Use an example" button sets text without focusing. A keyboard user who tabs through the select will not trigger warm-up until the textarea.
Change: say warm-up fires on the first of: textarea focus, select change, example click, or submit; and that it is idempotent.

**S9. Section 8.3: progress text.** The `stage` list (`pyodide`, `nltk`, `data`, `module`, `analyze`, `ready`) is a copy of the worker protocol. It does not say what to do when stages arrive out of order, repeat, or `pct` is missing, and the "first call" text "a few megabytes" is a promise about size.
Change: say unknown stages show the previous text, `pct` missing means an indeterminate `<progress>` (no `value`), and replace "a few megabytes" with a number taken from `build_info.json` or drop the number.

**S10. Section 5.2 panel 2: very long texts.** Rendering every sentence as a span with a marker, an sr-only span, and optional score on a long speech (hundreds of sentences) is a lot of DOM and a lot of screen-reader noise ("(positive, +0.67)" after every sentence). Highlight off still keeps markers and sr text.
Change: add a "Read without tone announcements" mode, or make the sr-only text conditional on the "Show scores" checkbox, and cap what is rendered at first paint (render per part lazily).

**S11. Section 6.1: x axis labels.** Part numbers only with an axis title "Stanza/Paragraph/Part" is good, but 6.2 says "same labels as 6.1". With more than 24 parts and `autoSkip`, some parts have no visible label, while the table lists all. A user cannot map a bar to a part.
Change: say tooltip and table are the mapping, and add "every Nth label is shown" to the chart summary when `autoSkip` is on.

**S12. Section 7.1 vs 8.2: "Part" wording.** 7 says generic word is "Part", but the Library card says "27 parts" for a lyrics text made of stanzas, and the summary tile (5.2) says "Parts" with sentence 6.5 using "Paragraph 3". Mixed vocabulary on one page.
Change: define one function `partWord(kind|rule, plural)` and say where each form is used (tile and card use the section type word when `sections[0].rule` is known, "parts" in generic prose).

## Nit

- **N1. Section 5.2 vs 5.3 counts:** "Parts at a glance" is panel 10, "Distinct base words" panel 4. Panel numbers in 5.3 skip 4, 7, 8, 9 on purpose, but the text says "same NLTK panels" and lists (10) "without the spaCy columns"; add "(4) shown in its unavailable state" to make the list complete.
- **N2. Section 2.2:** "Library card: Tone, Variety | NLTK mini badge" has an empty "Why" cell and two rows for the Parts table have empty cells; fill them or merge.
- **N3. Section 4.1:** nav label "About" in the wireframe versus "About the model" in the nav list; use one.
- **N4. Section 3.2:** `--ink` on `--surface` light is 16.5 and the others have two decimals; make it consistent.
- **N5. Section 4.3:** the tip button is 24x24 px but section 9 says buttons are at least 40 px high; say tip buttons are the exception allowed by WCAG 2.5.8.
- **N6. Section 5.5:** "pin the three project links at the top: repository, guide, deploy section" but only two exist in the footer (5.4/4.1); name the third or drop it.
- **N7. Section 5.6:** the not-found copy for an unknown text id has an unbalanced quotation mark in `"<id>`; fix the string.
- **N8. Section 11:** the knowledge-folder note ("Review Analyzer / Review detail") duplicates a note in the knowledge INDEX; tell the meta-agent once and delete from the spec.
- **N9. Section 6.4:** "title-free tooltip button" is clumsy wording; say "a `?` button, not a `title` attribute".
- **N10. Section 1 principle 4:** names `lib/panels.js`, which is a file path inside the frontend's own area; fine, but 11 also lists the plugin names, so keep one place.

## Where users may still be confused

1. Three "not available" messages for spaCy on Analyze (S7).
2. "Tone" and "Vocabulary variety" scores on Library cards have no visible scale (S4).
3. A "Positive" label on a bar that shows +0.05 neutral-looking values (S5).
4. Screen-reader noise on every sentence of the highlighted text (S10).
5. The accuracy headline "About 68%" next to a table showing 67.5%; users may ask why they differ. Say "rounded" in the caption (B1).
