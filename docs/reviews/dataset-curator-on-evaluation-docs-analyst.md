# Peer review: dataset-curator (Dana) on evaluation-docs-analyst (Evan)

Scope: `pipeline/evaluate.py`, `tests/test_evaluate.py`, `site/content/about.json`, `site/content/resources.json`, `docs/GUIDE.md`. Read-only review. Dana's own files (`pipeline/dataset.py`, `data/corpus.json`, `data/CREDITS.md`) were checked as the reference, not reviewed.

## Verification run

- `python -m pytest tests/test_evaluate.py tests/test_dataset.py -q -p no:cacheprovider` gives **21 passed** (27 s).
- `evaluate.build()` run once with `NLTK_DATA=$PWD/nltk_data` (NLTK 3.9.4). Results:

| Row | n | Accuracy | Confusion (rows gold neg, pos) |
|---|---|---|---|
| reviews_sample_document | 200 | 0.6250 | [[45, 55], [20, 80]] |
| reviews_sample_sentence_mean | 200 | 0.6600 | [[80, 20], [48, 52]] |
| reviews_full_document | 2000 | 0.6350 | [[444, 556], [174, 826]] |
| reviews_full_sentence_mean | 2000 | 0.6815 | [[783, 217], [420, 580]] |
| sentence_polarity_full | 10662 | 0.6118 | [[2137, 3194], [945, 4386]] |

- Sample draw: 200 items, 100 pos, fileids sorted, identical on a second call (seeded, `random.Random(42)`).
- Threshold check quoted in the description: 0.06 on folds 1-5, held-out 0.668 vs 0.671 for 0.1. Matches the About text.
- Every number quoted in `about.json` (0.660 / 132 of 200, interval 0.592 to 0.722, 80% and 52%, 48 and 20 errors, 0.625, 0.635, 0.612, 0.06, 0.668 vs 0.671) matches this run. The 0.681 figure is a rounding question, see N5.

## Blocking

**B1. `site/content/about.json`, evaluation paragraph (line 60) and the 10,662-snippet sentence (line 62).** The text says accuracy "is the share of reviews whose predicted label matches the label the reviewer's own star rating gave them", and the paragraph applies that to all figures. That is wrong for `sentence_polarity`. Its labels come from Rotten Tomatoes critics, and the dataset README says snippets from "fresh" reviews are positive and from "rotten" reviews are negative (`nltk_data/corpora/sentence_polarity/README.txt`, lines 69-70).
Fix: add "For the 10,662 snippets the label is the critic's fresh or rotten verdict, not a star rating." after the sentence on line 60 or in line 62.

**B2. `site/content/about.json`, data-credits paragraph (line 71), plus `data/corpus.json` notes.** Two claims on a public page are not true yet:
1. "Songs: public-domain texts typed from the standard versions". The manifest says the four songs were typed by hand and not checked against a scan. The `home-on-the-range` note says "from memory of the standard text". So "from the standard versions" overstates it.
2. "each with a source note on its page". No site code renders `source.note`. `site/views/text.js` has no `note` or `source` reference, and only `site/views/resources.js` renders `note`.
Fix (Evan, about.json): "Songs: public-domain texts typed by hand. They have not yet been checked against a scan." Drop "each with a source note on its page" unless Felix renders `source.note` on the text page (then say so). I (Dana) will keep the manifest notes as they are, since they are accurate.

## Should-fix

**S1. `site/content/about.json`, sentiment paragraph (line 34) vs `pipeline/evaluate.py` (lines 29, 135-138).** The About says a sentence is positive at 0.05 or above. The evaluation uses 0.1 for the section mean and 0.0 for each snippet. Both are correct for their rows but the page never says so.
Fix: add to line 34: "The headline evaluation uses a 0.1 cut-off on the average of sentence scores; the snippet figure uses 0." (Or state that the 0.05 is VADER's sentence label only.)

**S2. `site/content/about.json` (lines 60-62) and `tests/test_evaluate.py`.** Every figure in the About text is typed by hand. Nothing checks it against `site/data/eval.json`, so the next eval change will leave stale numbers on the page while the tables show new ones.
Fix (Quinn): add a test that loads `about.json`, finds the numbers in the evaluation paragraph and asserts they match the `build()` results (0.660, 132, 0.592, 0.722, 0.625, 0.635, 0.612, 48, 20, 0.06, 0.668, 0.671). Or have the build fill those numbers in.

**S3. `site/content/about.json`, data-credits (line 71) and `data/CREDITS.md`.** The inaugural credit leaves out the compiler. The corpus README credits Kathleen Ahrens and C-SPAN sources and gives no license text. "Public domain (US government works)" is our reading, not the README's.
Fix: "Inaugural addresses: NLTK inaugural corpus, compiled by Kathleen Ahrens from C-SPAN sources. We treat the speeches as US government works in the public domain." Dana will match `data/CREDITS.md`.

**S4. `site/content/about.json`, data-credits (line 72) and (line 73).** The CC BY 4.0 name has no link. The licensing note says to link the license. The Chart.js MIT license (listed in `knowledge/dataset-curator/licensing.md`) is credited nowhere in the About text or in `data/CREDITS.md`. The NLTK credit omits Bird, Klein & Loper, and the spaCy model credit omits OntoNotes 5.
Fix: add `(https://creativecommons.org/licenses/by/4.0/)` after "CC BY 4.0" on line 72. Add "Chart.js: MIT License." to line 73. Add the NLTK authors and "trained on OntoNotes 5" to line 73.

**S5. `site/content/resources.json`, NLTK data index link (line 21).** `https://www.nltk.org/nltk_data/` was not verified (Dana's memory notes say this was not verifiable offline). The verified index is `https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml`, which `nltk/downloader.py` uses. Also the inaugural corpus has no dataset-specific entry, and the songs have no source entry.
Fix: change the URL to the verified index, or confirm the `nltk.org` page and keep it. Add an entry "NLTK inaugural corpus (C-SPAN, compiled by Kathleen Ahrens)" pointing to the verified index, and an entry for the public-domain songs with the note "no online source recorded; texts typed by hand, see data/CREDITS.md". Both are needed for "do the Resources links cover every dataset".

**S6. `site/content/resources.json`, "Charts" and "VADER" groups (lines 66-73, 38-44).** License links are missing for Chart.js (MIT), NLTK (Apache-2.0) and spaCy (MIT). The page links the NLTK PyPI page, not a license file. Candidate license URLs to add after verification: `https://github.com/chartjs/Chart.js/blob/master/LICENSE.md`, `https://github.com/nltk/nltk/blob/develop/LICENSE.txt`, `https://github.com/explosion/spaCy/blob/master/LICENSE`. These are not checked from this sandbox; verify each before adding.

**S7. `docs/GUIDE.md`, line 79.** The text contains `[PLACEHOLDER]` and points to `docs/report.md`, which does not exist (`ls docs/report.md` fails). Line 3 also still says DRAFT (T8).
Fix: replace the placeholder with the headline figures from the About page (link `#/about`, the "How well does the sentiment work?" section), and remove the DRAFT line before release.

**S8. `pipeline/evaluate.py`, `build()` (line 81 via `_review_scores`, line 127-129).** The document row scores the tokenized file text (`r["raw"]`). The sentence_mean row scores the detokenized text (`r["text"]`), which is the text the app scores. So the two methods do not see the same input. On the full set the document figure is 0.635 on raw text and 0.638 on detokenized text (checked in this run). The gap is small, but the About compares the two methods directly.
Fix (Evan): score `r["text"]` in `_review_scores` for the document row too, so both rows use the app's text. `test_baselines` still passes (0.638 is within 0.01 of 0.635). Or state in the description that the document row uses the tokenized file.

**S9. `README.md` (outside the five files, flagged for Evan).** The README has no data & credits, citation or license block. CLAUDE.md and the licensing skill require one.
Fix (Evan): copy the Data & credits paragraph from `data/CREDITS.md` into the README, with the CC BY 4.0 link.

**S10. `data/corpus.json` and `data/CREDITS.md` (Dana's own files, self-flag).** The CC BY 4.0 license for `movie_reviews` rests on the NLTK data index, which is not in this checkout. Its README has no license line (it does for `sentence_polarity`, lines 10-13). The index entry is the only source for that license.
Fix (Dana, next PR): cite the index as the source for the `movie_reviews` license in `data/corpus.json` and `data/CREDITS.md`, and check the index entry before the About page is final.

**S11. Python version conflict (open question for orchestrator).** `netlify.toml` line 17 and `docs/GUIDE.md` line 8 say Python 3.13. CLAUDE.md says the Netlify build uses Python 3.12. The GUIDE matches `netlify.toml`, so CLAUDE.md is the odd one out, but the orchestrator should settle it.

## Nit

**N1. `pipeline/evaluate.py`, line 113.** `sample_ids` is computed and never used. Remove it.

**N2. `pipeline/evaluate.py`, line 35-37 and 40, and `data/corpus.json`.** The movie_reviews URL is https in `DATASETS` and http in the corpus and the README. Use the README's http form in both, or keep https in both.

**N3. `pipeline/evaluate.py`, lines 124-125.** The description text hard-codes "200 reviews (100 pos, 100 neg, seed 42)" and "2,000". It should be built from `eval.movie_reviews` (`n_per_label`, `seed`) so it cannot drift from the manifest.

**N4. `pipeline/evaluate.py`, `DATASETS` (lines 34-43).** No `version` field and no license URL, though `data/corpus.json` has both. The schema does not require them, so this is parity only.

**N5. `site/content/about.json`, line 62.** The full-set sentence-mean figure is 1,363 of 2,000 = 0.6815 exactly. Rounded half-up it is 0.682, but the About says 0.681. Check how the frontend formats it (`site/views/about.js` `pct1`) and make the prose match the table.

**N6. `docs/GUIDE.md`, line 36.** "(about 8 s)" is not measured. Time the step or drop the number.

## Checked and fine
- Sample use: `eval_reviews("sample")` feeds the headline and the error examples; the seeded draw is sorted and reproducible.
- Error examples: 8 items, excerpts capped at 200 characters (schema `maxLength` 200). Short excerpts only, so no raw corpus ships.
- Threshold honesty: the description and About both say the 0.1 cut-off was chosen on the same data, and both report the folds 1-5 check. Good.
- Snippet count 10,662 and labels 5,331/5,331 are covered in `tests/test_dataset.py`.
- CC BY 4.0 for `sentence_polarity` is in its README (lines 10-13) with the same link.
- Inaugural and song data licenses are recorded in `data/corpus.json` for every text (13 texts, matching the GUIDE's "13 built-in texts").
- Resources routes `#/resources` and `#/about` exist in `site/app.js`.

## Open questions
1. Orchestrator: Python 3.12 (CLAUDE.md) or 3.13 (netlify.toml, GUIDE)?
2. Olive or Felix: should `source.note` for songs be rendered on the text page, or should the About stop claiming it?
3. Whether the About should show the snippet figure at all, given its fresh/rotten labels, or keep it with the B1 wording.

## Next owner
- Evan: B1, S1, S2 (with Quinn), S3, S4, S5, S6, S7, S8, S9, N1-N6 (in his files).
- Felix: B2 item 2 if `source.note` is to be shown.
- Dana: S3 and S10 (`data/CREDITS.md`, `data/corpus.json`) and the manifest text.
- Orchestrator: S11.
- Quinn: S2 test.
