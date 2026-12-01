# UI spec: Speech & Lyrics Analyzer

Owner: Uma (ux-dataviz-designer). Reader: Felix (frontend-engineer). Source of truth for data shapes: `docs/plan.md` sections 3 and 4. Chart library: Chart.js **4.6.1** (UMD from jsDelivr, pinned in `index.html`).

Design test for every label: "Would a classmate who has never heard of 'type-token ratio' understand it?" Technical names (MATTR, VADER, lemma, collocation) appear only inside the "How this works" notes and the About page, never as a headline.

Contents: 1 Principles, 2 Source badges, 3 Color tokens, 4 Layout and shared components, 5 Views (wireframes), 6 Chart specs, 7 Labels and tooltips, 8 States and copy, 9 Accessibility checklist, 10 `data-testid` map, 11 Notes for other owners.

---

## 1. Principles

1. **Say where it came from.** Every result panel carries a badge: NLTK, spaCy, or spaCy + NLTK (section 2).
2. **Never color alone.** Tone is always: color + glyph (▲ ▼ ●) + word + number (section 3.3).
3. **Same scale everywhere.** Tone is always −1 to +1; variety is always 0 to 1; bars start at 0.
4. **Built and live results look the same.** Text detail and Analyze share panel code. Live results just have the spaCy parts replaced by one "unavailable" note. (File and plugin names are the frontend's choice; see section 11.)
5. **Plain words first, number second, method third** (method lives in "How this works").
6. **Model output can be wrong.** Wherever spaCy finds names, say "found automatically; may contain mistakes".
7. All user and corpus text enters the DOM with `textContent` (plan rule).

---

## 2. Source badges (NLTK vs spaCy)

### 2.1 Badge look

| Badge | Visible text | Shape (second, non-color cue) | Colors (tokens, section 3) |
|---|---|---|---|
| NLTK | `NLTK` | square corners (radius 3 px), 1 px solid border | `--nltk-fg` on `--nltk-bg`, border `--nltk-fg` |
| spaCy | `spaCy` | full pill (radius 999 px), 1 px solid border | `--spacy-fg` on `--spacy-bg`, border `--spacy-fg` |
| Both | `spaCy + NLTK` | two badges side by side: spaCy pill then NLTK square, separated by a visible `+` | both |

Markup: `<span class="badge badge-nltk">NLTK</span>`, `<span class="badge badge-spacy">spaCy</span>`. Font 0.75 rem, weight 600, padding 2px 8px, `white-space: nowrap`. The word is the primary cue; color and shape are secondary. Do not use an icon-only badge.

Each badge has an accessible description via the panel's "How this works" note (2.3), not via `title`.

### 2.2 Which panel gets which badge

Every panel root gets `data-source` and a badge in its header row.

| Panel (heading shown to the reader) | `data-source` | Badge(s) | Why (shown in "How this works") |
|---|---|---|---|
| Tone by part (sentiment chart + sentence mix) | `nltk` | NLTK | NLTK's VADER word list scores each sentence |
| The text, highlighted by tone (`sentence-text`) | `nltk` | NLTK | same VADER scores, one per sentence |
| Vocabulary variety by part | `nltk` | NLTK | NLTK tokenizer + word counts |
| Distinct base words (`lemma-richness`) | `nltk+spacy` | spaCy + NLTK | spaCy finds each word's base form; NLTK counts them |
| Most-used words (`top-words`) | `nltk` | NLTK | NLTK tokenizer, stop-word list, frequency counts |
| Word pairs (`collocations`) | `nltk` | NLTK | NLTK collocation finder |
| People / Places / Groups (`entities-*`) | `spacy` | spaCy | spaCy named-entity recognizer plus a hand-made name list |
| Key phrases (`noun-phrases`) | `spacy` | spaCy | spaCy noun chunks |
| Things and how they're described (`aspects`) | `spacy` | spaCy | spaCy noun chunks + adjectives |
| Parts table: columns Tone, Variety, Words | `nltk` | NLTK in the column group header | "One row per part, NLTK scores on the left" (7.3) |
| Parts table: columns People, Places, Groups | `spacy` | spaCy in the column group header | "spaCy counts on the right" (7.3) |
| Library card: Tone, Variety | NLTK mini badge on the line | `NLTK` | Same as the Tone and Variety panels |
| Library card: "N names" | spaCy mini badge on the line | `spaCy` | Same as the People / Places / Groups panels |
| About: accuracy tables | `nltk` | NLTK | VADER is an NLTK tool |
| Analyze: unavailable panel (`spacy-unavailable`) | `spacy` | spaCy | spaCy runs only at build time (5.3) |

Page header of Text detail also has a one-line legend: "Badges show which tool made each result: **NLTK** counts and scores words; **spaCy** finds people, places and phrases." with both badges inline.

### 2.3 "How this works" note

Under every panel title: one sentence of plain language (copy in section 7.3) plus a link "More on the About page" → `#/about`. The note is always visible (not hidden), max 2 lines.

---

## 3. Color tokens (CSS custom properties)

Light is `:root`. Dark is applied by `@media (prefers-color-scheme: dark) { :root { ... } }` **and** by `:root[data-theme="dark"]` (so a theme toggle can be added later; `:root[data-theme="light"]` forces light). Set `<meta name="color-scheme" content="light dark">` and `color-scheme: light dark` on `:root`. Charts must read tokens with `getComputedStyle(document.documentElement).getPropertyValue("--neg")` when created, and re-create when the `prefers-color-scheme` media query changes.

### 3.1 Token values

```css
:root {
  --bg: #F6F7F9;          --surface: #FFFFFF;
  --ink: #1A1F29;         --ink-muted: #4A5262;
  --border: #D5DBE3;      --border-strong: #6B7686;   /* border-strong = inputs, buttons */
  --accent: #0B57D0;      --focus: #0B57D0;           /* links, primary button fill, focus ring */
  --on-accent: #FFFFFF;
  --neg: #B3261E;  --neg-tint: #FBE3E0;
  --pos: #14607A;  --pos-tint: #D9ECF3;
  --neu: #5F6B7A;  --band: #E3E8EF;                   /* band = neutral zone fill, decorative */
  --series: #8A5A00;                                  /* single-series bars (variety, top words) */
  --grid: #D5DBE3;
  --nltk-fg: #7A4B00;   --nltk-bg: #FFF1D6;
  --spacy-fg: #4B2C8F;  --spacy-bg: #EEE7FB;
  --error-fg: #B3261E;  --error-bg: #FBE3E0;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --bg: #0F141B;          --surface: #181F29;
  --ink: #E8ECF2;         --ink-muted: #A9B3C2;
  --border: #2E3948;      --border-strong: #7D8999;
  --accent: #8AB4FF;      --focus: #8AB4FF;
  --on-accent: #0F141B;
  --neg: #FF8A80;  --neg-tint: #4A2326;
  --pos: #6CC4E0;  --pos-tint: #17394A;
  --neu: #9AA6B5;  --band: #243041;
  --series: #F0B45A;
  --grid: #2E3948;
  --nltk-fg: #FFD08A;   --nltk-bg: #3A2A0A;
  --spacy-fg: #CDB9FF;  --spacy-bg: #2B2150;
  --error-fg: #FF8A80;  --error-bg: #4A2326;
} }
:root[data-theme="dark"] {
  --bg: #0F141B;          --surface: #181F29;
  --ink: #E8ECF2;         --ink-muted: #A9B3C2;
  --border: #2E3948;      --border-strong: #7D8999;
  --accent: #8AB4FF;      --focus: #8AB4FF;
  --on-accent: #0F141B;
  --neg: #FF8A80;  --neg-tint: #4A2326;
  --pos: #6CC4E0;  --pos-tint: #17394A;
  --neu: #9AA6B5;  --band: #243041;
  --series: #F0B45A;
  --grid: #2E3948;
  --nltk-fg: #FFD08A;   --nltk-bg: #3A2A0A;
  --spacy-fg: #CDB9FF;  --spacy-bg: #2B2150;
  --error-fg: #FF8A80;  --error-bg: #4A2326;
}
```

The dark values are written out twice on purpose (once under the media query, once under `[data-theme="dark"]`) because CSS custom properties cannot be shared between a media query and a selector without a build step. Both blocks must stay identical; the implementer may instead generate one from the other, as long as the resulting values are the same.

Why these hues: negative = red-orange, positive = blue-teal (a red/green pair fails for red-green color blindness); neutral = slate grey; NLTK = amber, spaCy = violet (neither collides with the tone colors).

### 3.2 Contrast table (UNVERIFIED until a script run is pasted here)

Computed by hand with `L = 0.2126 R + 0.7152 G + 0.0722 B` (sRGB linearized) and ratio `(L1+0.05)/(L2+0.05)`, rounded to 2 decimals. **Not executed by a script**, so treat every number as unverified. The source of truth is the QA axe run in light and dark schemes (section 9); if axe and this table disagree, axe wins and the token is changed here. Targets: text ≥ 4.5:1, chart marks / borders / focus ring ≥ 3:1.

| Pair (foreground on background) | Light | Dark | Target | Pass |
|---|---|---|---|---|
| `--ink` on `--surface` | 16.50 | 13.98 | 4.5 | yes |
| `--ink` on `--bg` | 15.40 | 15.59 | 4.5 | yes |
| `--ink-muted` on `--surface` | 7.85 | 7.82 | 4.5 | yes |
| `--ink-muted` on `--bg` | 7.33 | 8.72 | 4.5 | yes |
| `--accent` (links, ring) on `--surface` | 6.39 | 7.93 | 4.5 / 3 | yes |
| `--accent` on `--bg` | 5.96 | 8.85 | 4.5 / 3 | yes |
| `--neg` on `--surface` | 6.54 | 7.26 | 4.5 / 3 | yes |
| `--neg` on `--bg` | 6.10 | 8.10 | 4.5 / 3 | yes |
| `--pos` on `--surface` | 7.04 | 8.37 | 4.5 / 3 | yes |
| `--pos` on `--bg` | 6.57 | 9.33 | 4.5 / 3 | yes |
| `--neu` on `--surface` | 5.42 | 6.70 | 4.5 / 3 | yes |
| `--neu` on `--bg` | 5.06 | 7.48 | 4.5 / 3 | yes |
| `--ink` on `--neg-tint` (highlighted sentence) | 13.5 | 11.36 | 4.5 | yes |
| `--ink` on `--pos-tint` (highlighted sentence) | 13.6 | 10.29 | 4.5 | yes |
| `--neg` glyph on `--neg-tint` | 5.34 | 5.90 | 4.5 | yes |
| `--pos` glyph on `--pos-tint` | 5.78 | 6.16 | 4.5 | yes |
| `--error-fg` on `--error-bg` | 5.34 | 5.90 | 4.5 | yes |
| `--series` on `--surface` (bars) | 5.93 | 8.51 | 3 | yes |
| `--series` on `--bg` | 5.53 | 9.49 | 3 | yes |
| `--nltk-fg` on `--nltk-bg` (badge text) | 6.64 | 9.66 | 4.5 | yes |
| `--spacy-fg` on `--spacy-bg` (badge text) | 8.49 | 8.34 | 4.5 | yes |
| `--border-strong` on `--surface` (input/button edge) | 4.60 | 4.67 | 3 | yes |
| `--border-strong` on `--bg` | 4.29 | 5.21 | 3 | yes |
| `--on-accent` on `--accent` (primary button) | 6.39 | 8.85 | 4.5 | yes (same ratio as accent on white / dark bg) |

Not tested because decorative and always duplicated by text: `--band` (neutral zone, labelled "neutral" and in the table), `--grid` and `--border` hairlines.

### 3.3 Tone encoding (all four channels, always together)

| Tone | Color | Glyph | Word | Position in charts |
|---|---|---|---|---|
| Positive (compound ≥ +0.05) | `--pos` | ▲ | "Positive" | bar goes up from 0 |
| Neutral (−0.05 to +0.05) | `--neu` | ● | "Neutral" | tiny bar at 0 inside the shaded band |
| Negative (≤ −0.05) | `--neg` | ▼ | "Negative" | bar goes down from 0 |

Format of a tone value anywhere in the UI: `▲ Positive +0.42` (glyph, word, signed number with a real minus `−`, 2 decimals; JSON has 4 dp, round for display). In dense spots (table cells, tooltips) keep all three: `▼ −0.31 Negative`.

**The label always comes from the JSON `label` field** (`sentiment.label`, `sections[i].label`, `sentences[i].label`, `index.json` `sentiment_label`). The frontend never recomputes a label from the number. Because the number is rounded to 2 dp for display, a part can show `+0.05` with the word "Neutral" (the true value was 0.0499) or `+0.05` with "Positive" (0.0500); that is expected and not a bug. Bar color, glyph and word always follow the label, never the displayed number.

### 3.4 Typography and spacing

- Font stack `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Base 1 rem = 16 px; body line-height 1.55; reading text (`sentence-text`) 1.0625 rem / 1.75, max width 68ch.
- Scale: h1 1.75 rem, h2 1.375 rem, h3 1.125 rem, small 0.875 rem. Never below 0.75 rem (badges only).
- Spacing unit 8 px (4, 8, 16, 24, 32, 48). Card padding 16 px (24 px ≥ 900 px). Border radius 8 px for cards.
- Breakpoints: ≤ 640 px one column; 641-1000 px one column with 2-up small panels; ≥ 1001 px content max-width 1080 px centered, small panels 2-up.
- Respect `prefers-reduced-motion: reduce`: Chart.js `animation: false`, no smooth scroll.

---

## 4. Layout and shared components

### 4.1 App shell (every view)

```
+--------------------------------------------------------------------------+
| [Skip to main content]   (visible only on focus)                         |
| Speech & Lyrics Analyzer  Library  Analyze your own  About the model  Resources |  <header> <nav aria-label="Main">
+--------------------------------------------------------------------------+
| <main id="main" tabindex="-1">  ... view ...                             |
+--------------------------------------------------------------------------+
| Built with NLTK 3.9.4 and spaCy 3.8.18 (from build_info.json, optional)  |  <footer>
| GitHub repo ↗ · Guide ↗ · Resources · Data credits (links to #/resources) |
+--------------------------------------------------------------------------+
```

- Brand "Speech & Lyrics Analyzer" is a link to `#/` (not an h1; each view owns exactly one `<h1>`).
- Nav links: `nav-library` "Library", `nav-analyze` "Analyze your own", `nav-about` "About the model", `nav-resources` "Resources". Current page has `aria-current="page"` **and** a 3 px underline (not color alone). On ≤ 640 px the nav wraps to two rows (no hamburger: fewer moving parts).
- Footer: `footer-repo-link` → https://github.com/alexz606/NLPFinal ("GitHub repository"), `footer-guide-link` → https://github.com/alexz606/NLPFinal/blob/main/docs/GUIDE.md ("Project guide"), a link "Resources" to `#/resources` (no testid; the header one owns `nav-resources`), "Data credits" also → `#/resources`. External links open in a new tab with `rel="noopener noreferrer"` and visually hidden text " (opens in a new tab)" plus a ↗ glyph.
- **Route changes and focus.** Always set `document.title` to "<View name> · Speech & Lyrics Analyzer". Then:
  - **First page load (no prior route): do not move focus and do not scroll**, so the skip link and the nav stay the first Tab stops and the browser announces the page title itself.
  - **Every later `hashchange`:** move focus to the new view's `<h1>` and scroll to top. This is what screen-reader and keyboard users need in a hash-routed app.
  - Every `<h1>` has `tabindex="-1"` (focusable by script only). `<main id="main" tabindex="-1">` is the skip-link target (`href="#main"`).
- `<noscript>` message in `index.html`: "This app needs JavaScript to draw the results."

### 4.2 Panel (card) component

```
+----------------------------------------------------------------------+
| <h2>Tone by part</h2>                              [NLTK]            |   header row: title left, badge(s) right
| One-sentence "How this works". More on the About page →              |
| ------------------------------------------------------------------- |
|  ... content (chart / list / table) ...                              |
+----------------------------------------------------------------------+
```

`<section class="panel" data-source="..." aria-labelledby="...">`; h2 per panel (h3 inside for sub-parts). Panel background `--surface`, 1 px `--border`, radius 8 px.

### 4.3 Metric tooltip component (`.tip`)

Each metric label is followed by a `<button type="button" class="tip" aria-describedby="tip-<id>" aria-label="What is Vocabulary variety?">?</button>` (24x24 px target: the one allowed exception to the 40 px button height in section 9, permitted by WCAG 2.5.8 because it meets the 24 px minimum). The `aria-label` uses a plain name passed separately from the visible label (for example "What is overall tone?", not "What is Overall tone (−1 to +1)?"). The tip text lives in `<span role="tooltip" id="tip-<id>" hidden>`. Shown on hover **and** keyboard focus; click or tap only ever shows it (never toggles it off), so it works on touch screens, and it stays open until blur, a tap elsewhere or Esc. Esc is handled by a `document`-level listener while a tip is visible (works for hover, too); it stays visible while the pointer is over it (WCAG 1.4.13). The tip box must not be clipped by a scroll container (use `position: fixed` from the button's rect) and must stay inside the viewport (`max-width: min(32ch, calc(100vw - 32px))`). Text copy is in section 7. Tip box: `--surface` background, 1 px `--border-strong`, `--ink` text, max-width 32ch.

### 4.4 Stat tile (summary row)

`<div class="stat"><span class="stat-value">1,366</span><span class="stat-label">Words</span></div>`. Value ≥ 1.5 rem. Label is plain words; tooltip button after the label where section 7 defines one.

---

## 5. Views (wireframes)

### 5.1 Library `#/`

Purpose: pick a text. Data: `index.json`. `<h1>`: "Library".

```
Library
Pick a speech, a song, or a sample review. Every result shows which tool made it.
Legend: [NLTK] counts and scores words   [spaCy] finds people, places and phrases

Inaugural addresses                                  (h2, testid library-group-speeches)
+-----------------------------+ +-----------------------------+ +---------...
| Inaugural Address           | | Second Inaugural Address    |
| John F. Kennedy · 1961      | | Abraham Lincoln · 1865      |
| 1,366 words · 27 parts      | | 701 words · 14 parts        |
| Tone  ▲ Positive +0.18  [NLTK]| ...
|  −1 |------●---------| +1   |   (meter: marker position = tone; "−1" and "+1" are real text)
| Vocabulary variety 0.78 [NLTK]|
| 24 names found       [spaCy]|
+-----------------------------+ +-----------------------------+
Public-domain songs                                  (testid library-group-songs)
  ...cards...
Sample reviews                                       (testid library-group-reviews)
  card extra line: "Reviewer's rating: positive" (from label pos/neg)
```

- Cards: CSS grid, `repeat(auto-fill, minmax(260px, 1fr))`, gap 16 px. A card is one `<a href="#/text/<id>" data-testid="text-card-<id>">` containing `<h3>` title. Whole card clickable; focus ring on the card; hover raises border color to `--border-strong`.
- Group headings use `index.json` `groups[].label` in manifest order; group container `data-testid="library-group-<groupId>"`.
- **`index.json` keys used by each card line** (each text entry): `id` (link target and testid), `title`, `author` and `year` (subtitle, omit nulls), `group` (which section the card sits in), `label` (reviewer's rating for reviews: `pos` / `neg`), `n_words`, `n_sections` (the "27 parts" count), `compound_mean` and `sentiment_label` (tone line and meter), `mattr` (variety line), `n_entities` (names line). Groups come from the top-level `groups[]` (`id`, `label`). If a key is absent the line is omitted, never shown as "undefined" or "null".
- **Card title rule.** Prefer `display_title` and `subtitle` if the build emits them (requested from build-pipeline-engineer; see section 11). Until then the frontend derives them: if `group === "reviews"`, title is "Sample review" and the small line is "ID " + the review number taken from `id` (ids look like `review-neg-cv000-29416`: take the last two hyphen-separated parts and join them with `_`, giving `cv000_29416`; if `id` does not match `^review-(pos|neg)-(.+)-(\d+)$`, show `title` unchanged). For all other groups the title is `title`.
- **The card is the one exception to "Tone (−1 to +1)".** It has no room for the full label, so the card line reads "Tone" and the scale is carried by the meter's end labels, the real text "−1" and "+1" at each end of the track.
- **Part word on the card.** "27 parts" uses `partWord` (section 7): the text's own word ("27 stanzas") when `sections[0].rule` is known, else "parts". `index.json` has no `rule`, so cards say "parts" until the build adds a `section_word`; the Text detail page uses the specific word.
- Tone meter: 100% wide, 8 px high track `--band`, center tick at 0, a 12 px marker (`--pos`/`--neg`/`--neu` fill, 2 px `--ink` outline), end labels as above. The track is `aria-hidden`; the line above it holds the real values.
- Numbers: Tone from `compound_mean` + `sentiment_label` (label never recomputed, see 3.3); variety from `mattr`; "N names found" from `n_entities` ("1 name found" singular).
- Reading order in the card: title → author/year → counts → tone → variety → names.
- States: loading ("Loading the library…" in `role="status"`, 6 skeleton cards of fixed height 168 px); error and empty in section 8.

### 5.2 Text detail `#/text/<id>`

`<h1 data-testid="text-title">` = title (+ author line). Data: `texts/<id>.json`. Panels in this order (the reader moves from the big picture to the details):

```
< Back to Library
Inaugural Address                                      (h1, testid text-title)
John F. Kennedy · 1961 · Inaugural addresses
[Tag line] Badges show which tool made each result: [NLTK] ... [spaCy] ...

Summary tiles:  Words 1,366 | Sentences 52 | Parts 27 | Overall tone ▲ Positive +0.18 | Vocabulary variety 0.78 (+ tooltips)

(1) Tone by part                                   [NLTK]   testid section-sentiment-chart
    How this works...
    Legend: ▲ Positive (+0.05 or more)  ● Neutral  ▼ Negative (−0.05 or less)
    [ bar chart, y −1..+1, neutral band shaded, zero line ]
    Sentence mix: [=== 41% positive ===|== 36% neutral ==|= 23% negative =]   (labelled segments)
    summary sentence ·  ▸ Show the numbers (table)

(2) The text, highlighted by tone                  [NLTK]   testid sentence-text
    [x] Highlight tone   [ ] Show scores
    Part 1
      ▲ Fellow citizens, we observe today ...  ● ...  ▼ ...
    Part 2 ...

(3) Vocabulary variety by part                     [NLTK]   testid section-richness-chart
    [ bar chart y 0..1 + dashed whole-text line ]
    summary · ▸ Show the numbers

(4) Distinct base words                  [spaCy + NLTK]   testid lemma-richness
    stat row: Distinct base words 455 · of 1,370 · Variety 0.74  (+ comparison to surface-form variety)

(5) Most-used words                                [NLTK]   testid top-words
    [ horizontal bar chart, top 15 ] · ▸ All 25 words (table)

(6) Word pairs                                     [NLTK]   testid collocations
    ranked list: "fellow citizens ×3"

(7) People · Places · Groups                      [spaCy]   testids entities-people / -places / -groups
    note: "Found automatically; may contain mistakes."
    three columns of chips; each chip: name, ×count, "in parts 1, 4", "list" tag if from the name list

(8) Key phrases                                    [spaCy]   testid noun-phrases
(9) Things and how they're described              [spaCy]   testid aspects

(10) Parts at a glance (table, one row per part; button "Jump to Part N" per row)
(11) Where this text comes from: credit, license, note, link  (from `source`)
```

Details:

- **Summary tiles** use: `n_words`, `n_sentences`, `sections.length`, `nltk.sentiment.compound_mean` + `label`, `nltk.richness.overall.mattr`.
- **Panel (1)** and **(3)** specs: section 6.1, 6.2. The "Sentence mix" is a CSS stacked bar (not Chart.js), computed from `nltk.sentiment.sentences[].label`: three segments whose widths are the percentages. No text sits on the colored fills (contrast is not guaranteed there); the labels are in a caption line **below** the bar in `--ink`, always present: "Positive 41% · Neutral 36% · Negative 23% (of 52 sentences)". Segment fills: `--pos`, `--neu`, `--neg`. Bar segments separated by 2 px `--surface` gaps, and each segment has a distinct pattern for grayscale: positive solid, neutral diagonal hatch (`repeating-linear-gradient`), negative dots (`radial-gradient`). The caption is the real information.
- **Panel (2) "The text, highlighted by tone"** (`sentence-text`): for each section, `<h3>` with the section label ("Stanza 2"), then a `<p>` rebuilt from `text` using sentence offsets (`char_start`/`char_end`); text between sentences is written as plain text nodes. For `kind: lyrics` keep line breaks (`white-space: pre-wrap`). Each sentence is `<span class="sent sent-pos|sent-neu|sent-neg" data-label="positive|neutral|negative" data-compound="0.6705">` and contains: a leading marker `<span class="sent-mark" aria-hidden="true">▲</span>` (small, 0.75 em), the sentence text, and a visually hidden `<span class="sr-only">(positive, +0.67)</span>` after the text, so screen readers get the word and number. Highlight "on": positive = `--pos-tint` background, negative = `--neg-tint` background, neutral = no background; plus 3 px bottom border: positive solid, negative dashed, neutral none (a second non-color cue). "Highlight tone" off: tints and borders removed, markers stay. "Show scores" on: after each sentence print `+0.67` in 0.75 rem `--ink-muted` (compound at 2 dp). Both are real `<input type="checkbox">` with `<label>`s, default: highlight on, scores off. **Sentences are not tab stops** (a speech has hundreds); hover shows a `title` with "Positive +0.67" as a mouse-only extra. Keyboard users use the scores checkbox and the table. The legend (same three glyph/word/number-range lines) sits above the text.
  - **Long texts (screen-reader noise and DOM size).** A third checkbox, "Read the tone of every sentence aloud" (`toggle-announce`, section 10.1), controls the `sr-only` "(positive, +0.67)" spans: default **on** when the text has 60 sentences or fewer, default **off** above that. When off, the `sr-only` spans are not rendered (the visible glyph marker stays `aria-hidden`; the table and the part-level chart summary still carry the tone for screen readers). For texts over 100 sentences render the sentences of each part lazily: part 1 immediately, later parts when they come near the viewport, and always when "Jump to Part N" targets them. The legend and the marker glyphs stay on whether or not highlight is on.
- **Panel (4) "Distinct base words"** (`lemma-richness`): from `nltk.lemma_richness`: tiles "Distinct base words" = `n_lemma_types`, "Words counted" = `n_lemmas`, "Vocabulary variety (base words)" = `mattr`. One sentence of comparison: "Counting 'run', 'ran' and 'running' as one word, this text uses 455 different base words, compared with 532 different word forms." (`n_types` from `nltk.counts`). If `lemma_richness` is null (live) see 5.3.
- **Panel (7)**: three sub-columns. Each testid sits on the column `<div>` that holds that column's `<h3>`, its list and its "Show all" button (not on the `<ul>` alone). The "all three empty" message (8.2) is a **sibling above** the columns with `data-testid="entities-empty"`, outside all three column divs. Testids: `entities-people` "People", `entities-places` "Places", `entities-groups` "Groups". Chip content (a plain `<li>`, not a button): `Abraham Lincoln ×2` then small muted `in parts 1, 4`; chips whose `source === "ruler"` carry a small text tag `list`. Under the column header: caption "Show 12 of 30" + button "Show all 30" when more than 12. Plain-language type words available in the chip's sr text: PERSON "person", GPE "country, city or state", LOC "natural place", FAC "building or site", NORP "nationality or group", ORG "organization". Footer line under all three: "Found automatically by spaCy, so there can be mistakes. Tag **list** means matched from our hand-made name list; no tag means found by spaCy's model." Section number lists: "in parts 1, 4" uses the section type word (Part / Paragraph / Stanza) from `sections[0].rule`; if more than 6 sections, show first 5 then "+3 more".
- **Panel (8) "Key phrases"** (`noun-phrases`): ranked list of up to 25, each row `text` + `×count` + `in parts ...`; first 10 shown, "Show all 25" button.
- **Panel (9) "Things and how they're described"** (`aspects`): up to 20 rows: bold `phrase` (e.g. "amazing grace"), `×count`, then smaller "described as: amazing ×3, sweet ×1" from `modifiers`; `in parts ...`. First 8 shown, "Show all" button.
- **Panel (10) "Parts at a glance"**: table columns: Part · Sentences · Words · [NLTK: Tone, Variety] · [spaCy: People, Places, Groups] · Most-used words (top 5 from `section_top_words`). Column group header row holds the badges. The table is `data-testid="parts-table"` (section 10.1). Each row's first cell holds `<button>` "Jump to Part 3" (the word follows `partWord`) which scrolls to and focuses that part's `<h3>` in panel (2). On ≤ 640 px the table scrolls horizontally inside a `tabindex="0"` region with `role="region"` and an `aria-label`.
- **Panel (11) "Where this text comes from"**: `source.credit`, `source.license`, `source.note` (if not null), link to `source.url` (if not null). Not a source-badged panel.
- Not found: unknown `<id>` → render the not-found message (section 8) with `data-testid="not-found"`.

### 5.3 Analyze your own speech or lyrics `#/analyze`

`<h1>`: "Analyze your own speech or lyrics". Data: none until submit; uses `site/pyodide-client.js`.

```
Analyze your own speech or lyrics
Paste a speech, essay or song lyrics. It runs in your browser: your text is not
uploaded anywhere.   [NLTK]
[spaCy] runs only when the site is built, so people, places and phrases are not
available here.   (visible on load, not only after a result)

What kind of text is it?   (analyze-kind)   ( ) Speech or essay  ( ) Song lyrics  ( ) Review
  hint under the select: "Speech: split into paragraphs, then sentences. Lyrics: split into stanzas, one line each."
Your text (label for textarea)                                       (analyze-input)
+----------------------------------------------------------------+
|                                                                |
+----------------------------------------------------------------+
 0 / 20,000 characters                         [Use an example]
[ Analyze ]  (analyze-submit)
status line (role="status", aria-live="polite")                      (analyze-status)
[error box, role="alert"]                                            (analyze-error)

--- results (analyze-results, appears after success) ---
Results for your text    (h2; focus moves here)
Summary tiles, then the same NLTK panels as Text detail: (1) Tone by part, (2) highlighted text,
(3) Vocabulary variety by part, (5) Most-used words, (6) Word pairs, (10) Parts at a glance
(without the spaCy columns). Panels (4) base words, (7) entities, (8) key phrases and (9) things
are NOT drawn separately; instead one combined panel closes the results:
[spaCy] "People, places, groups, phrases and base words"   (spacy-unavailable)
```

- `analyze-kind`: a `<select>` with the three kinds: values `speech`, `lyrics`, `review`; labels as above (default Speech or essay). Native `<select>` (keyboard and screen-reader friendly).
- `analyze-input`: `<textarea>`, min 10 rows, `aria-describedby` = counter + limit hint. Counter turns to the error style when > 20,000 and the submit stays enabled (so the standard error place shows the `too_long` message), counter text "21,350 / 20,000 characters: too long". The counter is not a live region and is not announced per keystroke; the length problem is announced once, through `analyze-error` (`role="alert"`), on submit. `aria-invalid="true"` is set on the textarea at submit when the text is empty or too long, and cleared on the next `input` event.
- `analyze-submit`: primary button "Analyze". While running: `disabled`, label "Analyzing…".
- **Warm-up (decision).** `warmUp()` is called when the Analyze view opens (not on page load of other views, so Library visitors never download the runtime; a visitor who lands straight on `#/analyze` starts the download at once, which is what they asked for). `warmUp()` is idempotent; calling it again from submit is harmless and is the fallback. If warm-up fails, hide the `<progress>` and set the status to "The analyzer couldn't be downloaded yet. It will try again when you press Analyze." (no stuck "Getting ready…" text).
- "Use an example" (`analyze-example`, optional but a stable handle for QA, section 10.1): fills the textarea with the first stanza of "Amazing Grace" (public domain, 1779) and sets kind to Song lyrics: "Amazing grace! How sweet the sound\nThat saved a wretch like me!\nI once was lost, but now am found;\nWas blind, but now I see." Frontend may hard-code this string.
- **One "not available" message, in two places that never show together.**
  - Before any result: only the one-line note in the intro (wireframe above). No panel.
  - After a result: one `spacy-unavailable` panel (`data-source="spacy"`, spaCy badge) at the end of the results. Heading: "People, places, groups, phrases and base words"; body: "spaCy runs only at build time, so people, places, noun phrases and base words aren't available for your own text." (plan wording plus base words), then "You can see them for every text in the Library." with a link to `#/`. Do not prefix it with "Not available for your own text."
  - There is **no separate `lemma-richness` panel** on Analyze. The `lemma-richness` testid exists only on Text detail; the combined `spacy-unavailable` panel covers base words. (Changes QA note 2 in section 11.)
- Parts table in live mode omits the spaCy column group completely.
- Results region keeps the previous result visible (dimmed 60% and `aria-busy="true"`) while a new analysis runs, then replaces it. On success: status text "Done. Results are below." and focus moves to the "Results for your text" heading.

### 5.4 About the model `#/about`

`<h1>`: "About the model". Data: `site/content/about.json` + `eval.json` (+ `build_info.json` for versions).

**Every figure in the wireframe below is a placeholder of the form `‹…›`. The real values come only from `site/data/eval.json`** (as of this writing the headline is the 200-review sample with accuracy 0.660, so the page reads "About 66% right"; the test fixture in `tests/fixtures/site_data/` has different numbers on purpose). Do not copy any number from this wireframe into code, copy or tests.

**Placement.** The eval panel ("How well does the tone score work?") is inserted **after the `about.json` section whose `id` is `"evaluation"`**; if no such section exists (or `about.json` failed to load) it is appended after all prose sections, and the eval error state shows there. The reader gets the explanation first, then the numbers.

```
About the model
(about.json sections: heading + paragraphs, in order; plain-language)
  ... section id "evaluation" ...
How well does the tone score work?              [NLTK]
Headline: "About ‹headline accuracy, whole %›% right" · "on ‹n› movie reviews (‹n_pos› positive, ‹n_neg› negative)"
Plain reading: "Guessing at random would score ‹chance, whole %›%." (only when the sample is balanced; else omit)

Test results  (eval-table)   caption: "... Accuracy is rounded to one decimal; the headline above is rounded to a whole number."
| Test | Texts checked | How the tone is turned into a verdict | Cut-off | Accuracy |
| ‹description› (whole-review score) | ‹n› | ... | ‹threshold› | ‹accuracy %, 1 dp› |
| ‹description› (sentence average; "This app", bold)  | ‹n› | ... | ‹threshold› | ‹accuracy %, 1 dp› |   <- the row where `headline` is true
| ... one row per `results[]` entry
▸ Show precision and recall (second table)

Confusion matrix  (confusion-matrix)        Which test?  [select, default headline]   (confusion-select)
|                      | Predicted negative | Predicted positive |
| Actually negative    | ‹TN› (of ‹n_neg›)  | ‹FP›               |
| Actually positive    | ‹FN›               | ‹TP› (of ‹n_pos›)  |
caption (generated): "Correct answers are on the diagonal (‹matrix[0][0]› + ‹matrix[1][1]› = ‹sum› of ‹n›)."

Where it gets it wrong (up to 8 snippets)   gold / predicted / score / first 200 characters
Tools and versions (from build_info.json): NLTK, spaCy + model, Pyodide, Chart.js
```

- Never hard-code numbers: every figure comes from `eval.json`. Percentages: `accuracy` × 100, 1 decimal in the table (for 0.660: "66.0%"); in prose the headline is rounded to a whole number ("about 66%"). The table caption says so ("rounded to one decimal; the headline is rounded to a whole number") so readers see why "about 66%" and "66.0%" are the same figure.
- The diagonal sum in the matrix caption is generated: `labels` order is read from `confusion.labels` (do not assume `[neg, pos]`); the sum is the two diagonal cells and `n` is the matrix total.
- `eval-table`: real `<table>` with `<caption>` "How often the tone verdict matches the reviewer's rating", `<th scope>` on rows and columns. The headline row has text "This app" in the first cell (not color only) and `<strong>`.
- Row text from `results[].description` + `unit`, with `method` mapped: `document` → "Whole review scored in one go", `sentence_mean` → "Each sentence scored, then averaged (what this app shows)", `sentence` → "One short snippet at a time".
- `confusion-matrix`: plain `<table>` (no heatmap, per knowledge), `<th scope="row/col">`; the two diagonal cells have a small text tag "correct" under the number. Row headers say "Actually …" and column headers "Predicted …" so the axes are unmistakable. `<select>` "Which test?" (`confusion-select`) lists `results[]` (default: the `headline` result).
- Errors list: each `<li>` shows "Reviewer said negative, tool said positive (score +0.21)" then the snippet in a `<blockquote>` via `textContent`.
- Versions line is small print.
- States: loading, error in section 8. If `eval.json` is missing, the About text still renders and the eval area shows the error state.

### 5.5 Resources `#/resources`

`<h1>`: "Resources". Data: `site/content/resources.json` `{"groups":[{"title","links":[{"label","url","note"}]}]}`.

```
Resources
Everything this project used, and where to read more.
Container (resources-list):
  <h2>Group title</h2>
  <ul>
    <li><a href=... target=_blank rel="noopener noreferrer">Label ↗<span class=sr-only> (opens in a new tab)</span></a>
        <span class=note>note</span></li>
```

- All links `https://`. Link text is the label (never "click here"); the note follows in `--ink-muted`.
- Also pin the two project links at the top: repository and guide (they come from `resources.json`; do not hard-code; the footer holds the same two).
- States: loading / error (section 8). Empty `groups` → "No resources listed yet."

### 5.6 Not found (any other hash)

`<h1>` "Page not found" with `data-testid="not-found"` container: "We couldn't find that page. Go to the Library." (link to `#/`). Same container is used for an unknown `#/text/<id>` with the message `We don't have a text called "<id>".` (id inserted with `textContent`, closing quote included) followed by "Go to the Library."

---

## 6. Chart specs (Chart.js 4.6.1)

Common to all charts:

- Each chart = `<figure class="chart">` containing: a sized wrapper `<div class="chart-box" style="position:relative;height:...">` with `<canvas role="img" aria-label="...">`; a `<p class="chart-summary">` (long description sentence, section 6.5); `<details><summary>Show the numbers</summary><table>…</table></details>`. The wrapper (or panel) carries the testid from the contract.
- Chart options: `responsive: true`, `maintainAspectRatio: false`, `animation: false` when `prefers-reduced-motion`, built-in `legend` hidden (we render HTML legends), `Chart.defaults.font.family = "system-ui…"`, `font.size = 13`, `color` = `--ink-muted`, grid color = `--grid`.
- Wrapper heights: sentiment and variety 240 px (≥ 641 px) / 200 px (≤ 640 px); top words 26 px per bar + 56 px (about 446 px for 15 bars).
- Tooltips: `backgroundColor` `--surface`, `titleColor`/`bodyColor` `--ink`, `borderColor` `--border-strong`, `borderWidth` 1, `padding` 10, `displayColors: false` (the glyph and word in the text carry the tone).
- If `window.Chart` is undefined: skip the canvas, show a notice "The chart could not load. The numbers are in the table below." and render the `<details>` with `open`.
- The `<table>` lives in `<details>`; when the chart is missing the details is `open` so the table is visible.
- Max 15 categories in ranked charts; sections can reach 36 (a long speech) and are still all plotted.

### 6.1 Tone by part (`section-sentiment-chart`, NLTK)

| Item | Spec |
|---|---|
| Type | `bar` (vertical), one dataset |
| Data | `nltk.sentiment.sections[i].compound_mean` (4 dp) |
| x labels | section number only ("1", "2"…); x axis title = type word: "Stanza", "Paragraph" or "Part" from `sections[0].rule` (stanzas / paragraphs / equal_chunks). Full label ("Stanza 3") goes in the tooltip title |
| x ticks | `autoSkip: false` when ≤ 24 parts; `autoSkip: true, maxRotation: 0` when more, so labels never collide. When `autoSkip` is on, some bars have no visible number: the tooltip title (full label) and the table (every part) are the mapping, and the chart summary adds "Every few part numbers are shown on the axis; hover a bar or see the table for all {N}." |
| y axis | `min: -1, max: 1`, `ticks.stepSize: 0.5`, tick text with sign (`+0.5`, `0`, `−0.5`), title "Tone (−1 very negative to +1 very positive)" |
| Zero line | `scales.y.grid.color` function: tick value 0 → `--ink-muted`, `lineWidth` 2; other ticks `--grid`, width 1 |
| Neutral band | inline plugin `neutralBand`: fill rect from y=−0.05 to y=+0.05 across the chart area with `--band` in `beforeDatasetsDraw` (bars drawn over it). The "neutral" label is drawn in `afterDatasetsDraw`, 12 px `--ink-muted`, at the **left** end inside the plot (`textAlign: "left"`, x = `chartArea.left + 4`), just above the band (at 240 px high the band is only about 6 px tall, too thin to hold text), with no backing rectangle. If it would collide with a bar, drop the canvas label: the HTML legend already says "Neutral (between −0.05 and +0.05)" |
| Bar color | per-bar array: label positive → `--pos`; neutral → `--neu`; negative → `--neg` (use `nltk.sentiment.sections[i].label`). `borderColor` same, `borderWidth: 2` so tiny bars still show |
| `minBarLength` | 3 (px) so near-zero parts stay visible |
| `barPercentage` / `categoryPercentage` | 0.8 / 0.9 |
| Non-color cues | bar direction (up/down from the zero line), the tooltip word, the HTML legend with glyphs, the table |
| Tooltip | title: "Stanza 3"; lines: `▼ −0.31 Negative`, `12 sentences`, `Positive 17% · Neutral 8% · Negative 75%` (from `pos_share`, `neu_share`, `neg_share`, rounded to whole %) ; when `n_sentences` < 3 add a line "Very short part: take this score lightly." |
| `aria-label` | "Tone by part, bar chart from −1 to +1. 27 parts. Details below." |
| Table columns | Part · Sentences · Tone (glyph + word + number) · Positive % · Neutral % · Negative % |
| Legend (HTML, above chart) | `▲ Positive (+0.05 or more)` `● Neutral (between −0.05 and +0.05)` `▼ Negative (−0.05 or less)`, each glyph colored with the token; text in `--ink` |
| Reference | overall tone shown in the summary tiles, not drawn on the chart (keeps the zero line unambiguous) |

### 6.2 Vocabulary variety by part (`section-richness-chart`, NLTK)

| Item | Spec |
|---|---|
| Type | mixed: `bar` dataset (parts) + `line` dataset (whole-text reference, 2 points spanning all categories, drawn as a dashed horizontal line; use a dataset with the same value repeated per category, `pointRadius: 0`) |
| Data | `nltk.richness.sections[i].mattr`; reference = `nltk.richness.overall.mattr` |
| x axis | same labels as 6.1 |
| y axis | `min: 0, max: 1`, `stepSize: 0.25`, tick labels formatted to two decimals with trailing zero trimmed (0, 0.25, 0.5, 0.75, 1; never rounded to 0.3 / 0.8). Title: two lines, `["Vocabulary variety", "(0 repeats a lot, 1 never)"]`, 12 px, so it is not clipped in a 240 px chart. Never truncated |
| Bar color | `--series`; `borderColor` `--series` 1 px |
| Short parts | where `mattr_window < 50` (part has fewer than 50 words, so it falls back to a plain different-word ratio): fill uses a diagonal-hatch canvas pattern (stripes `--series` on `--surface`, 45°, 6 px) and the tooltip adds "Short part (23 words): measured differently, so don't compare it directly." Legend entry for hatch: "Hatched = fewer than 50 words" |
| Null values | `mattr: null` (no words): no bar, tooltip "No words in this part", table cell "n/a" |
| Reference line | `--ink-muted`, `borderDash: [6, 4]`, `borderWidth: 2`; HTML legend entry "- - - Whole text 0.78" (value from overall mattr). With a single part the line has nothing to span: omit both the line and its legend entry, and say the whole-text value in the summary instead |
| Tooltip | title part label; `Vocabulary variety 0.75 (0 to 1)`, `61 words, 45 different words`, `Words used once: 84%` (hapax_ratio × 100), short-part note if any |
| `aria-label` | "Vocabulary variety by part, bar chart from 0 to 1. 27 parts. Details below." |
| Table columns | Part · Words · Different words · Vocabulary variety · Different-word ratio · Words used once |

### 6.3 Most-used words (`top-words`, NLTK)

| Item | Spec |
|---|---|
| Type | `bar`, `indexAxis: "y"` |
| Data | first 15 of `nltk.top_words` (word, count); full 25 in the table |
| Axes | y = words (`ticks.font.size 13`, left); x = count, starts at 0, integer ticks, title "Times used" |
| Color | `--series` |
| Value labels | inline plugin `barValueLabels` draws the count just past each bar end (12 px, `--ink`, 6 px gap); always outside the bar, so reserve space with `layout.padding.right: 28` |
| Tooltip | `"freedom": used 8 times` |
| `aria-label` | "Most-used words, horizontal bar chart. Top 15 words. Details below." |
| Table | Rank · Word · Times used (all 25) |
| Note | "Common little words like 'the' and 'of' are left out." (shown under the chart, from the stop-word rule) |

### 6.4 Lists that are not charts

People / Places / Groups, key phrases, aspects and word pairs are **ranked lists, not charts**, because each is a name with a small count and the names are the content.
Word pairs (`collocations`): `<ol>` of up to 10 rows: pair text (`phrase`) in bold, `×count`, and a "strength" word: do not show the likelihood-ratio `score` as a headline. Show it only behind a `?` tooltip button on the column header (a real button, not a `title` attribute): "Strength: higher means the two words are together more often than chance would explain." and print the value as small muted number "strength 21.4" (1 decimal). Order is the JSON order (score desc).

### 6.5 Text alternatives (generated by `lib/panels.js`)

Short alternative = canvas `aria-label` (per chart above). Long alternative = `<p class="chart-summary">` generated from the data, same words as the UI, 2 decimals, real minus sign.

- **Tone**: "Tone by part: starts {label} ({v} in {first part}), lowest in {part} ({v}, {label}), highest in {part} ({v}, {label}), ends {label} ({v} in {last part}). {N} parts." Ties pick the first. Example: "Tone by part: starts positive (+0.42 in Paragraph 1), lowest in Paragraph 3 (−0.31, negative), highest in Paragraph 5 (+0.61, positive), ends neutral (+0.02 in Paragraph 7). 7 parts."
- **Variety**: "Vocabulary variety by part ranges from {min} in {part} to {max} in {part}; the whole text scores {overall}. {k} short parts (under 50 words) are measured differently." (omit last clause if k = 0)
- **Top words**: "Most-used words: {w1} ({c1} times), {w2} ({c2}), {w3} ({c3}), and {n−3} more in the table."
- If there is only one part: "This text has one part, so there is nothing to compare across parts."

---

## 7. Labels and tooltips (plain-language copy)

Rules: show the scale with every number ("Tone +0.42, from −1 to +1"; the Library card is the one exception, 5.1); use "about" for model-derived numbers in prose; one-sentence tooltip; no jargon in the label itself.

**One word per place: `partWord(rule, plural)`.** The reader's section type word is **Stanza** (`rule: stanzas`, lyrics), **Paragraph** (`rule: paragraphs`, speech/review with blank lines) or **Part** (`rule: equal_chunks`, or any unknown rule). The function returns that word, singular or plural ("Stanza"/"Stanzas", lowercase in prose).
- Use the specific word wherever a text's `sections[0].rule` is known: the summary tile, the chart axis title and tooltip titles, "in parts 1, 4" lists, table headers, "Jump to {word} N" buttons, the highlighted-text `<h3>`s, chart summaries.
- Use plain "part"/"Parts" only in generic prose that is not about one text (intros, the About page, tooltips of shared metrics) and on Library cards, where the rule is not in `index.json` (5.1).
- On Analyze, the rule follows the kind chosen (lyrics → Stanza; speech and review → Paragraph; very short text → Part).

### 7.1 Metrics shown in the UI

| JSON field | Label (what the reader sees) | Tooltip (one line) | Where |
|---|---|---|---|
| `nltk.counts.n_words`, `richness.*.n_words` | Words | "Every word counted, repeats included." | tiles, tables |
| `nltk.counts.n_types`, `richness.*.n_types` | Different words | "How many distinct words, each counted once." | tables, tooltips |
| `nltk.counts.n_sentences`, `sentiment.sections[].n_sentences` | Sentences | "Sentences found by NLTK's sentence splitter. Song lines count as sentences." | tiles, tables |
| `sections.length` | Parts / Stanzas / Paragraphs | "The text is cut into parts so you can see how it changes." | tiles |
| `sentiment.compound_mean` (overall, section) | Tone (−1 to +1) | "How positive or negative the words are, from −1 (very negative) to +1 (very positive), using the VADER word list. This is the average over sentences." | everywhere |
| `sentiment.label` / `sentences[].label` / `sections[].label` | Positive / Neutral / Negative | "Positive is +0.05 or higher, negative is −0.05 or lower, anything between is neutral." | legends, tiles |
| `sentiment.sentences[].compound` | Sentence tone | "Tone of this one sentence, −1 to +1." | highlight scores |
| `sections[].pos_share / neu_share / neg_share` | Positive / Neutral / Negative sentences (%) | "Share of this part's sentences with that tone." | tooltip, table, sentence mix |
| `richness.*.mattr` | **Vocabulary variety** | "Share of different words in every 50-word stretch, averaged. Higher means less repetition." | everywhere |
| `richness.*.mattr_window` | Stretch length (words) | "How many words each stretch holds. Parts shorter than 50 words use all their words." | table footnote only |
| `richness.*.ttr` | Different-word ratio | "Different words divided by total words. It drops in longer texts, so don't compare long and short ones." | table |
| `richness.*.root_ttr` | Variety, adjusted for length | "Different words divided by the square root of total words. Less affected by length than the plain ratio." | table (hidden on narrow screens) |
| `richness.*.hapax_ratio` | Words used once | "Share of the different words that appear only one time." | table, tooltip |
| `lemma_richness.n_lemmas` | Words counted (base forms) | "Words after each is reduced to its base form." | lemma panel |
| `lemma_richness.n_lemma_types` | Distinct base words | "Different words after grouping forms like run, ran and running." | lemma panel |
| `lemma_richness.ttr`, `.root_ttr`, `.mattr` | Different-word ratio (base) / Variety adjusted for length (base) / Vocabulary variety (base words) | same as the matching rows above, applied to base words | lemma panel |
| `top_words[].word / count` | Most-used words / Times used | "Words used most often, leaving out little words like 'the' and 'of'." | top-words |
| `section_top_words` | Most-used words in this part | "Top 5 words in this part, little words left out." | parts table |
| `collocations[].phrase / count` | Word pairs / Times together | "Two words that appear next to each other more often than chance would explain." | collocations |
| `collocations[].score` | Strength | "Higher means the pair sticks together more." | collocations |
| `spacy.entities.people[]` | People | "Names of people, found automatically by spaCy. May contain mistakes." | entities |
| `spacy.entities.places[]` | Places | "Countries, cities, states, landmarks and buildings, found automatically by spaCy. May contain mistakes." | entities |
| `spacy.entities.groups[]` | Groups | "Nationalities, parties and organizations, found automatically by spaCy. May contain mistakes." | entities |
| entity `count` | Times mentioned | — | chip `×n` |
| entity `sections` | in parts 1, 4 | "Which parts mention it." | chip |
| entity `source` = `ruler` | list (tag) | "Matched from our hand-made list of names, because the model often misses them." | chip tag |
| entity `source` = `model` | (no tag) | "Found by spaCy's trained model." | legend line |
| `spacy.noun_phrases[]` | Key phrases | "Short noun phrases the text uses most, like 'fellow citizens'." | noun-phrases |
| `spacy.aspects[]` | Things and how they're described | "A thing and the describing words used with it, like 'amazing grace'." | aspects |
| `aspects[].modifiers` | described as | "Describing words (adjectives) used with this thing." | aspects |
| `spacy.sections[].people / places / groups / noun_phrases` | People / Places / Groups / Key phrases (counts) | "How many are mentioned in this part." | parts table |
| `n_entities` (index) | N names found | "People, places and groups found by spaCy." | library card |
| `eval.results[].accuracy` | Accuracy | "How often the tone verdict matches the reviewer's own rating. Guessing would score about 50%." | About |
| `eval.results[].n` | Texts checked | — | About |
| `eval.results[].threshold` | Cut-off | "Scores at or above this count as positive; below it, negative." | About |
| `per_label.*.precision` | Of those called positive/negative, how many were right | "Precision: of the reviews we called positive, the share that really were." | About (collapsed table) |
| `per_label.*.recall` | Of the real positive/negative, how many we found | "Recall: of the reviews that really were positive, the share we caught." | About |
| `per_label.*.f1` | Balance of both | "F1: one number that is low if either of the two above is low." | About |
| `confusion` | Confusion matrix → heading "Right and wrong answers" | "Rows are what the reviewer said; columns are what the tool predicted." | About |
| `nltk_version`, `spacy_version`, `model`, `model_version` | Tools and versions | — | About, footer |
| `sections[].rule` | (used only to pick Stanza / Paragraph / Part) | — | labels |

### 7.2 Page and component copy

| Place | Copy |
|---|---|
| Library intro | "Pick a speech, a song, or a sample review. Every result shows which tool made it." |
| Badge legend | "Badges show which tool made each result: NLTK counts and scores words; spaCy finds people, places and phrases." |
| Library card names line | "24 names found" / "1 name found" / "No names found" |
| Reviews group card | "Reviewer's rating: positive" / "negative" |
| Analyze intro | "Paste a speech, essay or song lyrics. It runs in your browser: your text is not uploaded anywhere." |
| Analyze kind hints | Speech or essay: "Split into paragraphs, then sentences." Song lyrics: "Split into stanzas (blank-line gaps), one line at a time." Review: "Split into paragraphs, then sentences." |
| Sentence mix caption | "Positive 41% · Neutral 36% · Negative 23% (of 52 sentences)" |
| Parts too short | "Very short part: take this score lightly." |
| Entities footer | "Found automatically by spaCy, so there can be mistakes. Tag list means matched from our hand-made name list; no tag means found by spaCy's model." |
| Show more | "Show all 30" / "Show fewer" (button toggles `aria-expanded`) |

### 7.3 "How this works" one-liners (one per panel, plus "More on the About page")

| Panel | Sentence |
|---|---|
| Tone by part | "NLTK's VADER word list gives every sentence a tone score, and each bar is the average for one part." |
| The text, highlighted by tone | "Each sentence is shaded and marked by its own tone score: ▲ positive, ● neutral, ▼ negative." |
| Vocabulary variety by part | "For every 50-word stretch NLTK works out the share of different words, then averages the stretches, so short and long texts can be compared fairly." |
| Distinct base words | "spaCy reduces each word to its base form (run, ran, running become run) and NLTK counts how many different ones remain." |
| Most-used words | "NLTK counts every word and leaves out little words like 'the' and 'of'." |
| Word pairs | "NLTK looks for two words that appear together more often than chance would explain." |
| People, places, groups | "spaCy reads the text and picks out names it recognizes, plus a few we added by hand because the model misses them." |
| Key phrases | "spaCy finds noun phrases, such as 'fellow citizens', and counts how often each appears." |
| Things and how they're described | "spaCy links a thing to the describing words used with it, such as 'amazing grace'." |
| Parts at a glance | "One row per part, with the NLTK scores and the spaCy counts side by side." |
| About: accuracy | "We scored ‹n› movie reviews whose rating we already know and counted how often the tone verdict matched." (`‹n›` from the headline result in `eval.json`) |

---

## 8. States and copy

Every fetch has loading, empty and error states. Status messages that appear without user action go in a `role="status"` (`aria-live="polite"`) region; failures the user must notice use `role="alert"`. All messages are plain text (`textContent`). Reserve the final height (skeleton block or min-height) so the layout does not jump.

### 8.1 Data loading (Library, Text, About, Resources)

| State | Copy | Markup |
|---|---|---|
| Loading | "Loading…" next to the view name, e.g. "Loading the library…", "Loading this text…", "Loading the test results…", "Loading resources…" | skeleton blocks + `role="status"` text |
| Error (fetch fails or JSON invalid) | "Couldn't load {the library / this text / the test results / resources}. Check your connection and try again." plus a **Retry** button; second line (muted): "If you opened this file directly from your computer, start a local web server instead (see the Guide)." with link to the guide | `role="alert"`, error colors |
| Library empty (0 texts) | "The library is empty. The site's data has not been built yet." | plain panel |
| Text 404 | Section 5.6 | `not-found` |
| Chart.js missing | "The chart could not load. The numbers are in the table below." | notice above `<details open>` |

### 8.2 Empty results inside a text

| Panel | Empty copy |
|---|---|
| People | "No people found in this text." |
| Places | "No places found in this text." |
| Groups | "No groups found in this text." |
| All three empty | "spaCy found no people, places or groups. It only finds names it recognizes, so this can be empty or incomplete." (one message, `data-testid="entities-empty"`, a sibling above the three column divs, not inside them; columns still render with their individual line) |
| Key phrases | "No key phrases found." |
| Things and how they're described | "No describing words were found next to a thing." |
| Word pairs | "No pair of words appears together at least twice, so there is nothing to show." |
| Most-used words | "No words left after removing little words like 'the' and 'of'." |
| Part with no words (`mattr` null) | "n/a" in tables and "No words in this part" in tooltips |
| `n_sentences` of a part < 3 | tooltip note "Very short part: take this score lightly." |
| Single part | chart still draws one bar; summary says "This text has one part, so there is nothing to compare across parts." |

### 8.3 Analyze: Pyodide loading and progress

One `role="status"` region (`analyze-status`) near the button. Plain-text progress with a native `<progress max="100">` (labelled "Loading the analyzer") shown while loading, driven by worker `progress.pct`. Stages come from the worker protocol:

| `stage` | Copy (status text) |
|---|---|
| (before any message) | "Getting ready. The first time, your browser downloads the analyzer; next time it is much faster." (no size promise; add "about {n} MB" only if `build_info.json` provides the number) |
| `pyodide` | "Starting Python in your browser… {pct}%" |
| `nltk` | "Loading the language tools (NLTK)… {pct}%" |
| `data` | "Loading word lists and sentence data… {pct}%" |
| `module` | "Preparing the analyzer… {pct}%" |
| `analyze` | "Reading your text… {pct}%" |
| `ready` | "Analyzer ready." (then immediately continue if the user already pressed Analyze) |
| result | "Done. Results are below." |

Robustness: an unknown `stage` keeps showing the previous stage's text (never blank, never an error); a repeated or out-of-order stage is ignored for the live region (announce each known stage at most once) but still updates the `<progress>`; a missing `pct` makes the `<progress>` indeterminate (no `value` attribute) and the status text omits the "{pct}%" part.

If the worker's `message` field has text, show it as a muted second line (truncate, never as the only information). Announce a stage change at most once per stage (do not update the live region on every percent tick; update the visible `<progress>` only). Percent is for sighted users; the text sentence is what the live region announces.

### 8.4 Analyze: errors (`analyze-error`, `role="alert"`, with ! icon and the word "Error:" at the start so it is not color only)

| `code` | Copy | Next step shown |
|---|---|---|
| `empty` | "Error: There are no words to analyze. Paste some text and try again." | focus returns to the textarea |
| `too_long` | "Error: That text is {n} characters. The limit is 20,000 (roughly 3,000 words). Shorten it and try again." | focus returns to the textarea |
| `wasm_unsupported` | "Error: This browser can't run the analyzer (it needs WebAssembly). Try a current version of Chrome, Edge, Firefox or Safari. You can still browse the Library." | link to Library |
| `load_failed` | "Error: The analyzer couldn't be downloaded. Check your connection and try again." | **Try again** button |
| `python_error` | "Error: Something went wrong while analyzing your text. Try again, or try a shorter text." | **Try again** button; message from worker in a `<details>` "Technical details" |
| any other / no code | "Error: Something unexpected happened." + Technical details | **Try again** button |

**Who checks what.** The frontend checks emptiness (after trim) and length before posting to the worker: empty → `empty` message immediately; more than 20,000 characters → `too_long` with `{n}` = the length it counted (shown with thousands separators). The worker repeats both checks and may return the same codes; the frontend renders either with the same copy (for a worker-returned `too_long`, use `{n}` from the worker if given, else the frontend's own count). `aria-invalid="true"` is set on the textarea at the moment the error is shown (on submit) and cleared on the next `input` event. The error box replaces any previous error and clears on the next submit.

### 8.5 Offline / no-script
`<noscript>`: "This app needs JavaScript to draw the results." The Library works offline only if previously loaded (no promise made).

---

## 9. Accessibility checklist (what axe and a keyboard user will test)

- One `<h1>` per view; panels `<h2>`; sub-parts `<h3>`; no skipped levels. Landmarks: `<header>`, `<nav aria-label="Main">`, `<main>`, `<footer>`. Skip link first in the DOM.
- Focus: 3 px outline `--focus` with 2 px offset on every interactive element (`:focus-visible`); never `outline: none` without replacement. Focus ring contrast ≥ 3:1 (6.39 light, 8.85 dark on page backgrounds).
- Targets ≥ 24 x 24 px (WCAG 2.2 target size minimum); buttons/inputs ≥ 40 px high, except the 24 px `?` tip buttons (WCAG 2.5.8 exception, 4.3).
- Programmatic focus targets that are not controls (the `<h1>`, the `<h3>` after "Jump to Part N") get a visible indicator too: `.reading h3:focus { outline: 2px dashed var(--focus); outline-offset: 4px; }`; `h1:focus` may stay unstyled because the page title just changed.
- Forms: visible `<label for>` on textarea and select; error text linked with `aria-describedby`; `aria-invalid="true"` on the textarea when empty/too long.
- Charts: `role="img"` + `aria-label` + summary sentence + table (section 6). Tooltips on canvas are mouse-only extras; all numbers are in the table.
- Tables: `<caption>` (visually hidden is fine), `<th scope>`, no empty header cells.
- Live regions: only `analyze-status` (polite) and `analyze-error` (`role="alert"`). The loading text for data views also sits in a polite status region.
- Links vs buttons: links navigate (`<a href>`), buttons act (`<button>`).
- Language: `<html lang="en">`.
- Zoom: layout works at 200% zoom and 320 px width without horizontal page scroll (only the parts table scrolls inside its own region).
- Color alone is never the only cue: tone (glyph + word + number + bar direction), badges (word + shape), highlighted sentences (tint + border style + marker + sr text), hatch for short parts, "This app" and "correct" text tags in About.
- Reduced motion respected. No autoplay, no timers.
- Both themes should pass axe, which is the source of truth (the table in 3.2 is unverified); e2e should run axe in light and dark (`page.emulateMedia({ colorScheme: "dark" })`).

---

## 10. `data-testid` map (from plan section 6; where each lives)

| testid | View | Element |
|---|---|---|
| `nav-library` `nav-analyze` `nav-about` `nav-resources` | all | the four header nav links |
| `footer-repo-link` `footer-guide-link` | all | footer links (repo, guide) |
| `library-group-<groupId>` | Library | the `<section>` of each group (`speeches`, `songs`, `reviews`) |
| `text-card-<id>` | Library | the card `<a>` |
| `text-title` | Text detail | the `<h1>` |
| `section-sentiment-chart` | Text, Analyze results | tone panel's chart container (wraps canvas, summary, details+table) |
| `section-richness-chart` | Text, Analyze results | variety chart container |
| `top-words` | Text, Analyze results | top-words chart container |
| `collocations` | Text, Analyze results | word-pairs list container |
| `sentence-text` | Text, Analyze results | highlighted-text container |
| `lemma-richness` | Text only | distinct-base-words panel (not on Analyze; see 5.3) |
| `entities-people` `entities-places` `entities-groups` | Text | the three column `<div>`s, each holding its `<h3>`, list and "Show all" button |
| `noun-phrases` | Text | key phrases panel |
| `aspects` | Text | described-things panel |
| `analyze-input` | Analyze | textarea |
| `analyze-kind` | Analyze | select |
| `analyze-submit` | Analyze | button |
| `analyze-status` | Analyze | status region |
| `analyze-results` | Analyze | results container (rendered only after success) |
| `analyze-error` | Analyze | error box (rendered only on error) |
| `spacy-unavailable` | Analyze (results only) | the one combined spaCy "not available" panel |
| `eval-table` | About | results table |
| `confusion-matrix` | About | matrix table |
| `resources-list` | Resources | container of groups/links |
| `not-found` | unknown route / unknown text id | message container |

Additional attributes (not in the contract, safe to add): `data-source` on every panel root; `data-label` and `data-compound` on sentence spans; `data-part="<index>"` on part rows and headings.

### 10.1 v1.1 testids (not yet implemented)

**Proposals only.** They are not part of the contract above, and the existing tests must keep passing without them. The frontend adds them when convenient; QA may use a proposed id only after it exists in `site/`. "Contract" means: once added, renaming needs a heads-up to QA.

| Proposed testid | View | Element | Status |
|---|---|---|---|
| `entities-empty` | Text | the "all three empty" message, sibling above the columns (5.2, 8.2) | contract once added |
| `parts-table` | Text, Analyze | the "Parts at a glance" `<table>` | contract once added |
| `jump-to-part-<index>` | Text, Analyze | the "Jump to Part N" button in row `<index>` (0-based, same as `data-part`) | contract once added |
| `toggle-highlight` | Text, Analyze | "Highlight tone" checkbox | contract once added |
| `toggle-scores` | Text, Analyze | "Show scores" checkbox | contract once added |
| `toggle-announce` | Text, Analyze | "Read the tone of every sentence aloud" checkbox (5.2 panel 2) | contract once added |
| `show-all-noun-phrases`, `show-all-aspects`, `show-all-entities-people`, `show-all-entities-places`, `show-all-entities-groups` | Text | the "Show all N" / "Show fewer" button of each list (one button toggling `aria-expanded`) | contract once added |
| `show-all-words` | Text, Analyze | the "All 25 words" `<details>` of the top-words panel | optional |
| `retry-button` | Library, Text, About, Resources | the Retry button in the load-error state (8.1) | contract once added |
| `analyze-retry` | Analyze | the "Try again" button in `analyze-error` (8.4) | contract once added |
| `analyze-example` | Analyze | the "Use an example" button (5.3) | contract once added |
| `confusion-select` | About | the "Which test?" `<select>` | contract once added |
| `card-tone-<id>`, `card-variety-<id>`, `card-names-<id>` | Library | the tone, variety and names lines inside `text-card-<id>` | optional |
| `sentence-mix` | Text, Analyze | the stacked sentence-mix bar plus its caption | optional |

---

## 11. Notes for other owners (not edits; for handoff)

- **frontend-engineer:** build tokens exactly as in 3.1; all inline plugins named here (`neutralBand`, `barValueLabels`, hatch pattern) are small `plugins: [...]` objects local to a chart, no extra libraries. Everything here is expressible with Chart.js 4.6.1 core options (`minBarLength`, `indexAxis`, `scales.y.grid.color` as a function, `animation`, mixed bar+line).
- **qa-test-engineer:** (1) the data tables sit inside a closed `<details>`, so they exist but are not "visible" until opened; assert with `toHaveCount` or open the details first. (2) `lemma-richness` exists only on Text detail; on Analyze the single `spacy-unavailable` panel covers base words (changed from the earlier draft; update any test that expects `lemma-richness` on Analyze). (3) `not-found` is also used for an unknown text id. (4) `nav-resources` is only on the header link; the footer Resources link has no testid. (5) Run axe in light and dark schemes; axe, not the 3.2 table, is the contrast source of truth. (6) **About numbers: compare against `site/data/eval.json` (headline accuracy, `n`, matrix cells), never against literal figures such as 68% or 59/76**; the wireframe numbers are placeholders. (7) The proposed testids in 10.1 are not implemented; do not depend on them yet.
- **frontend-engineer:** `index.html` first load: no focus move (4.1). Analyze: `warmUp()` on view open, idempotent (5.3). About: eval panel after the `evaluation` section (5.4). Inline plugins are `neutralBand`, `barValueLabels` and the hatch pattern; file layout is yours.
- **build-pipeline-engineer (request, not a change I made):** optionally emit `display_title`, `subtitle`, and a `section_word` (or `rule`) per `index.json` entry so cards need no id parsing (5.1).
- **evaluation-docs-analyst:** About copy comes from `about.json`; the headline sentence and balanced-sample "guessing at random" comparison are generated from `eval.json` by the frontend, so keep `about.json` free of hard-coded accuracy numbers, and include a section with `id: "evaluation"` so the eval panel lands after it.
- **meta-agent / knowledge:** `knowledge/ux-dataviz-designer/` says "Review Analyzer / Review detail" (the INDEX screen list) and its label table lacks speech/lyrics terms (Stanza, Paragraph, "Parts"); also add notes on WCAG 1.4.13 (tooltips) and 2.5.8 (target size). No change was made by me.
