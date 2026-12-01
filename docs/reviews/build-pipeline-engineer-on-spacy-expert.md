# Review: build-pipeline-engineer on spacy-expert

Scope: `pipeline/spacy_features.py`, `pipeline/entity_patterns.jsonl`, `tests/test_spacy_features.py`.
Method: read the code, ran `pytest -q tests/test_spacy_features.py` (18 passed), validated `extract()` output against `schema/text.schema.json#/$defs/spacy` with jsonschema (Draft 2020-12), probed odd inputs, and ran the ruler against all inaugural speeches to see which patterns fire.

## Blocking

### B1. The `Union` pattern truncates `Soviet Union` / `European Union`
`pipeline/entity_patterns.jsonl:1`
The one-token pattern `Union` runs before `ner`, and the NER respects pre-set entities. Probe:
`"The Soviet Union and the European Union met."` gives `[('The Soviet', GPE), ('Union', GPE), ('the European', ORG), ('Union', GPE)]`.
`Soviet Union` occurs 3 times in the corpus, so the output is wrong on real data. The pattern also fired 140 times and overrode the model on all 140.
Fix: delete the bare `Union` pattern. If the Lincoln "the Union" sense is wanted, use a two-token pattern that needs the determiner (`[{"LOWER":"the"},{"ORTH":"Union"}]`). The ruler would then also own "the", which `_norm_key` strips. Add a test for `"Soviet Union"`.

## Should-fix

### S1. Other bare-token patterns split longer names
`pipeline/entity_patterns.jsonl:19,21`
- `West` (LOC) gives `West` for "West Virginia" and "West Point". The model's span is lost.
- `Lord` (PERSON) gives `Lord` and `Nelson` for "Lord Nelson". It is also a title, not a name, and the ENTITY_BLOCKLIST already drops the titles "speaker" and "chief justice".
- `American` (NORP, line 10) and `Americas` are low value. The model already got `American` right in 177 of 184 hits.
`west` fired 9 times and changed the model's answer only 4 times. `lord` fired 6 times.
Fix: drop `West` and `Lord`. Keep a pattern only if it demonstrably fixes a model error without clipping longer names. Record the evidence for every kept pattern in a sidecar (see S2).

### S2. Patterns are not justified in the repo
`pipeline/entity_patterns.jsonl`
JSONL cannot hold comments. A run over the 58 inaugural texts shows:
- `khe-sanh` never fires. The corpus spells it `Khe Sahn` (2009-Obama).
- Only the patterns with the most changed hits earn their place: `united-states` (154), `god` (108), `america` (11), `congress` (8), `union` (140, see B1).
Fix: add `pipeline/entity_patterns.md`, or a `"_why"` field if the loader tolerates it. For each pattern give the source text, the model's wrong output and the corrected output. Drop `khe-sanh`. Optionally add a test that fails when a pattern fires on no corpus text, to catch dead patterns.

### S3. The blocklist is only tested for membership
`tests/test_spacy_features.py:95-96`, `pipeline/spacy_features.py:32-44`
`test_blocklist_drops_known_false_positive` asserts `"fellow-citizens" in sf.ENTITY_BLOCKLIST`, which proves nothing about behaviour. The comments claim each entry was seen on a specific text, but nothing reproduces that.
Fix: run `nlp("Fellow-citizens, we meet.")` and assert no entity with key `fellow-citizens`. Or monkeypatch the blocklist to empty and assert the entity returns, which proves the filter does the work. Also store the source file for each entry, for example as a dict `{key: "1961-Kennedy hemisphere ORG"}`.
Blocking by exact normalised key is correct here. Blocking "government" and "nation" will hide a genuine ORG that uses those words, and the code comment should say so.

### S4. Section lookup assumes sections are sorted by `char_start`
`pipeline/spacy_features.py:71-79`
`bisect` on unsorted starts silently misassigns. Probe: sections given as `[{index:1,start:22},{index:0,start:0}]` put every entity in section 0.
Fix: in `_section_finder` use `ordered = sorted(sections, key=lambda s: s["char_start"])`, or assert sortedness and raise. The build can fail loudly on this.

### S5. Tests do not validate against the schema
`tests/test_spacy_features.py:51-57`
`test_block_shape` checks only top-level key names. I validated the output against the `spacy` `$def` for empty, short, unsorted and odd-index inputs, and it conforms, so the code is fine. Nothing guards it, though.
Fix: add a `jsonschema.Draft202012Validator({**defs["spacy"], "$defs": defs})` check to `run()` (jsonschema is in `requirements-dev.txt`). Include the empty and short inputs.

### S6. The determinism test is weak
`tests/test_spacy_features.py:164-165`
It compares two calls in one process, so it cannot catch set or hash-order leaks. The code looks clean: sets are sorted at output and ties break on key. A leak could still creep in.
Fix: add a subprocess test that runs `extract` under `PYTHONHASHSEED=1` and `=2` and compares `json.dumps(sort_keys=True)`. That is the same "run twice and diff the hash" check the build does.

## Nit

- N1 `pipeline/spacy_features.py:200,225` The noun-chunk iteration runs twice (`_noun_phrases` and `_aspects`). Cost is negligible, but compute `list(doc.noun_chunks)` once and pass it in.
- N2 `pipeline/spacy_features.py:115-132` Per-section group counts use each mention's own label. Entity lists use the key's top label. A key tagged both GPE and PERSON can show up in the places list while its mentions are counted under people in `sections[].people`. The test only checks the grand total. Either count per-section by the key's winning label, or document it.
- N3 `pipeline/spacy_features.py:77-78` Text before the first section start, or in a gap, is assigned to the previous or first section (`max(i, 0)`). That is reasonable but undocumented.
- N4 `tests/test_spacy_features.py:159` `test_empty_and_no_sections` uses "Hello.", not empty text. I probed `""` with `[]` and with one section, and both pass the schema. Add them as real cases.
- N5 `tests/test_spacy_features.py:143-149` `test_entity_cap_30` asserts `<= 30` with 35 names. It passes even if the model finds only 5. Assert `== 30` or that the model found more than 30.
- N6 `pipeline/spacy_features.py:50` The version check reads `nlp.meta["version"]`, which is correct. The `3.8.0` constant is duplicated in `requirements.txt`. A comment pointing to it would stop the two drifting apart.
- N7 `pipeline/build.py:146` (not under review) `nlp.pipe(normed, batch_size=8)` is fine for long documents. `list(...)` holds ~2000 Docs in memory at once. That is fine at this size, but consuming the generator per review would be leaner.

## Checked and fine

- **Model load:** once, 0.25 s, via `load_nlp()`. The build calls it once and uses `nlp.pipe`.
- **Speed:** 100 docs of about 1,500 words took 2.4 s, so 2,000 reviews is well inside the Netlify build budget.
- **Odd input:** `""` with no sections, `""` with one section, a 3-character text, and non-sequential section indices all produce schema-valid output.
- **Determinism in code:** all lists are ranked by `(-count, key)`, `_top` breaks ties alphabetically, and section lists are sorted. No timestamps appear in the output.
- **Size:** the caps (30 per entity group, 25 noun phrases, 20 aspects, 5 modifiers) keep the spacy block far below the 60 KB per-review budget.
- **Ruler ordering:** `entity_ruler` sits before `ner` with `validate: True`, and the ruler's `ent_id_` correctly drives `source: "ruler"`.
