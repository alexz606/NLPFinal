# Review: dataset-curator files (reviewer: Evan, evaluation-docs-analyst)

Scope: `pipeline/dataset.py`, `data/corpus.json`, `data/lyrics/*.txt`, `data/CREDITS.md`, `tests/test_dataset.py`, plus a spot-check of spaCy entities in `site/data/texts/*.json`. Read-only; no files edited except this one. I re-ran the sampling code and compared the lyrics against the standard texts from memory (no scan or network available, so lyric findings are "to verify", not proven).

## Limitations of this review (first, on purpose)
- Lyric comparison is against my recollection of the standard texts, not a scan.
- `site/data/eval.json` does not exist in the checkout right now (only `build_info.json`, `index.json`, `texts/`), so I could not check how the headline number is reported. I read `pipeline/evaluate.py` only for how it uses the sample.

## Verified OK
- Sample is balanced and seeded: `eval_reviews("sample")` gives 200 reviews, 100 pos / 100 neg; two calls return identical lists; uses `random.Random(42)` on sorted fileids, never the global RNG.
- Sample covers all ten folds (cv000-cv999): per-fold counts 13 to 25. No fold is missing.
- Mean length of the sample is 749 words vs 746 for all 2,000, so no obvious length bias.
- The 4 library reviews (`pos/cv000_29590`, `pos/cv001_18431`, `neg/cv000_29416`, `neg/cv001_19502`) are **disjoint** from the 200-review sample (checked: all four `in sample` = False).
- Every text entry has license and credit; validator rejects blanks; both Pang & Lee datasets are CC BY 4.0 with citations.
- Amazing Grace (6 stanzas), Star-Spangled Banner (4), America the Beautiful (1911, 3 stanzas) match the standard texts as far as I can tell. Years 1779, 1814, 1911 are right (all public domain in the US).

## Blocking
None for the code. One item becomes blocking if the About page or report states "1873 text" (see S1).

## Should-fix
**S1. `data/lyrics/home-on-the-range.txt` is not the 1873 text, and the manifest admits it was typed "from memory".**
- Stanza 3 mixes versions: "the bright diamond sand / Throws its light from the glittering stream" (standard 1873/1904 versions use "sands ... Throw light from their glittering stream" or "land ... sand ... stand"). Stanza 4 contains "the warm sunny glow of the Colorado, / Where the bright sunshine loves to go", which I do not recognise from any published version; the Higley/Kirwin text has "On the banks of the Beaver, where seldom if ever, / Any poisonous herbage doth grow." The file also has "skies are not cloudy" where 1873 reads "sky".
- Public-domain status is not in doubt, but "published 1873 text" in `corpus.json` (`year`, `source.note`, `credit`) and in `CREDITS.md` is a claim the file does not support. `CREDITS.md` also says "typed by hand from the standard public-domain texts" while the manifest note says "from memory": the two disagree.
- Fix: replace the file with a text copied from a verifiable public-domain source (e.g. the 1873 Smith County Pioneer printing or the 1904 Lomax version) and record its URL in `source.url`; or keep the file but change the note, `credit` and `CREDITS.md` to "traditional version, wording not verified" and drop "1873 text".

**S2. The disjointness of library reviews and eval sample is true but never stated.** `corpus.json` and `CREDITS.md` say the four reviews are "sample reviews" and the eval is a "200-review balanced sample", which a reader will read as the same thing. Fix: add one sentence to `data/CREDITS.md` and the `movie_reviews` dataset `used_for`: "The 4 library reviews (cv000 and cv001 files) are not in the 200-review evaluation sample; both are drawn from the same 2,000-review corpus, so they are inside the full-set evaluation." Add a test: `assert not {fileids of library reviews} & {r["fileid"] for r in eval_reviews("sample")}`. As written, nothing stops a seed change from overlapping them silently.

**S3. `test_eval_sample_matches_seeded_draw` is tautological.** It re-implements the same `Random(42).sample` calls, so it passes even if the draw logic changes in both places, and it does not catch a different Python's `random.sample` behaviour. Fix: also assert a pinned fingerprint, e.g. `hashlib.sha256("\n".join(fids).encode()).hexdigest()` equal to a literal recorded now (and the first three fileids), so the 200 reviews cannot drift between Netlify's Python 3.12 and a local interpreter.

**S4. Possible threshold-tuning leakage in the headline (for the pipeline owner, flagged here because the sample is defined here).** `evaluate.py` states the 0.1 threshold was chosen earlier on the full 2,000 reviews, and the headline is `reviews_sample_sentence_mean` on the 200-review sample, which is a subset of that tuning data. That is disclosed in the code docstring, but the sample number is therefore not held-out. It also has wide error bars: with n=200 and accuracy near 0.68, the 95% interval is about +/-6.5 points, so a sample number like 0.66 or 0.70 is not distinguishable from the full-set 0.680. Fix: in the report and About copy say both facts in the first paragraph (threshold picked on the same corpus; n=200 gives about +/-6.5 points), and prefer the full-set figure, or the folds 6-10 held-out figure that `threshold_check` already computes, as the headline. Option for the dataset side: give `eval_reviews` a `subset="heldout"` (cv500-cv999) so a truly untouched slice exists.

**S5. Dataset license facts that are unchecked are marked, but the manifest does not carry the caveat.** `CREDITS.md` says the inaugural "public domain" status is "our reading" and VADER MIT was not checked locally; `corpus.json` records both as plain "Public domain" / no caveat on the `datasets` entries. Fix: add `"license_checked": false` (or a `note`) to the `inaugural` entry and show the caveat in the About page text. Also the inaugural `url` points to the NLTK index.xml, which is not a page about that corpus; use the README path or the NLTK data page.

## Nit
- N1. `amazing-grace.txt`, stanza 2 line 3: "How precious did that grace appear" is missing its trailing comma ("appear,"); trivial but it changes punctuation-based counts.
- N2. `dataset.py` `KINDS` and manifest `kind` "lyrics" vs group id "songs" use different words for the same thing; fine, but name it once in the docstring.
- N3. `test_nltk_fileids_exist` only checks fileid existence; also assert `movie_reviews.categories(fid) == [label]` for the 4 library reviews so a wrong label cannot ship.
- N4. Review titles are the raw fileid ("Movie review pos/cv000_29590"); consider a friendlier title for the UI (Uma/Felix).
- N5. `load_manifest` silently falls back to the repo root for relative paths; fine, but unit-test it.

## spaCy entity spot-check (for Spencer)
Counts below are from `site/data/texts/*.json`; text is as emitted.

Obvious false positives:
| File | Entity | Emitted label | Problem |
|---|---|---|---|
| review-neg-cv000-29416 | "critique" | PERSON | common noun (lowercase text) |
| review-pos-cv000-29590 | "creepy" | NORP | adjective |
| review-pos-cv000-29590 | "campbell" (x2) | ORG | surname of a person (Bruce Campbell / reviewed film), also in cv001 review |
| review-pos-cv000-29590 | "gore", "graham", "albert" | PERSON | "gore" is a common noun in a horror review; others are first/last name fragments |
| review-pos-cv000-29590 | "joe gould's", "martin childs'" | PERSON | possessive 's / ' included in the span; should normalise |
| review-pos-cv000-29590 | "ians holm" | PERSON | truncated "ian holm" (tokenisation artefact of lowercased text) |
| review-neg-cv001-19502 | "baldwin" | GPE | surname (an actor), not a place |
| review-neg-cv001-19502 | "jamie lee" | PERSON | truncated "Jamie Lee Curtis"; "stan winston's" has possessive |
| review-neg-cv001-19502 | "gore" (x2) | PERSON | common noun |
| review-pos-cv001-18431 | "bee" | ORG | spelling bee, not an organisation |
| review-pos-cv001-18431 | "reese" | NORP | first name of Reese Witherspoon; also listed again inside a span |
| review-pos-cv001-18431 | "tracy flick (reese witherspoon" | PERSON | span includes an opening parenthesis; should be split |
| review-pos-cv001-18431 | "george washington" | PERSON | probably a school or character name reference; verify context |
| Amazing Grace, Star-Spangled Banner, America the Beautiful, all speeches | "God" (1-6), "Lord" | PERSON | deity as PERSON: defensible but misleading in a "people" list; Spencer to decide (suppress via entity_ruler or label as DEITY) |
| song-home-on-the-range | "Solomon" | PERSON | "Solomon vale" is a place (Solomon River valley) |
| speech-1789-washington | "republican" | NORP | lowercase adjective ("republican model of government"), not a group |
| speech-1865-lincoln | "Union" (x4) | GPE | political entity of the Civil War: defensible, but "North and South" as LOC is also questionable |
| speech-1933-roosevelt | "States" | GPE | fragment of "United States" / "the States"; duplicates "United States" |
| speech-1933-roosevelt | "Congress" | ORG | acceptable |
| speech-2009-obama | "Khe Sahn" | GPE | actually Khe Sanh, a battle site (source spelling is in the NLTK text); fine as place but misspelled in source |
| speech-2009-obama | "Earth", "West" | LOC | acceptable but weak |
| speech-1961-kennedy | "Americas", "West" | LOC | acceptable but weak |

Pattern: lowercase review text yields name fragments, possessives and surnames mislabelled as ORG/GPE, which matches the known limitation (spacy-ner skill). Fix options for Spencer: strip trailing "'s"/"'" and parentheses when normalising; add `entity_ruler` patterns for "gore" (exclude), "campbell" (PERSON), "God"/"Lord" (decision); or title-case obvious names before NER for reviews only. The presentation should keep the "low confidence on lowercase reviews" note.

## Summary of counts
Blocking: 0. Should-fix: 5 (S1 lyric provenance, S2 undisclosed disjointness, S3 tautological sample test, S4 headline not held-out and wide error bars, S5 license caveat not in manifest). Nit: 5.
