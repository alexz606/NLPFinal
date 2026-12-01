# Deterministic output

Goal: the same commit and the same input produce byte-identical `site/data/`. This makes diffs meaningful and caches effective.

## `json` (Python docs › json)
```python
json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
```
- `sort_keys=True`: "the output of dictionaries will be sorted by key" (docs example: `json.dumps({"c": 0, "b": 0, "a": 0}, sort_keys=True)` → `{"a": 0, "b": 0, "c": 0}`).
- `separators=(",", ":")` gives the most compact output (the docs show it under "Compact encoding").
- `allow_nan=False` raises `ValueError` on NaN/Infinity, which aren't valid JSON. Catch divide-by-zero bugs early.
- `ensure_ascii=False` keeps UTF-8 characters (smaller and readable); write files with `encoding="utf-8"`.

## Randomness (Python docs › random)
- Use a private generator: `rng = random.Random(42)`; `rng.sample(sorted(fileids), k)`.
- The global `random` functions share hidden state, which any library can disturb.
- Always **sort before sampling** so the order of corpus files can't change the sample.
- The random docs have a section, "Notes on Reproducibility", on when sequences repeat across versions; keep the Python version pinned.

## Rounding and ordering
- Metrics: `round(x, 3)`; VADER compound: `round(x, 4)` (NLTK already rounds compound to 4).
- Sort lists: counts descending, then text ascending (`sorted(items, key=lambda x: (-x["count"], x["text"]))`).
- Never write timestamps into data files. `build_info.json` holds versions and `git_sha` only; `git_sha` is the one value allowed to differ between runs.

## Check
```bash
S=<your scratchpad>
python -m pipeline.build --out $S/a && python -m pipeline.build --out $S/b && diff -r $S/a $S/b
```
Or run twice into `site/data` (build owner and QA only) and compare `sha256sum site/data/index.json site/data/texts/*.json`. Same for the zip: run the bundler twice and compare `sha256sum site/pyodide/nltk_data.zip` (fixed `ZipInfo` date 1980-01-01, sorted entries).

## Sources
- https://docs.python.org/3/library/json.html
- https://docs.python.org/3/library/random.html
