---
name: deterministic-builds
description: "Making the build produce byte-identical output for identical input: sorting, rounding, seeds, pinned versions. Use when writing the build script or debugging diffs between builds."
user-invocable: false
---

# Deterministic builds

- `json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False)` for data files; `indent=2` only for files people read.
- Round floats explicitly (3 dp metrics, 4 dp compound). Avoid `NaN`: use `allow_nan=False` so it fails loudly.
- Sampling uses `random.Random(42)`, never the global `random` state. Sort input fileids before sampling.
- Sort every list that has no natural order (entities by count desc then text).
- No timestamps in data files; put build metadata (git SHA, versions) in one `build_info.json` (the only file that may differ between runs: `git_sha`).
- Zips: sorted entries, fixed `ZipInfo` date 1980-01-01, fixed permissions (`pipeline/bundle_pyodide.py`).
- Check: run the build twice and compare hashes.

## Deeper reference
- [`knowledge/build-pipeline-engineer/deterministic-json.md`](../../../knowledge/build-pipeline-engineer/deterministic-json.md)

## Sources
- https://docs.python.org/3/library/json.html
- https://docs.python.org/3/library/random.html
