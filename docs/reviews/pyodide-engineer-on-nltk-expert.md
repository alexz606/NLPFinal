# Review: `pipeline/nltk_features.py` + `pipeline/sections.py` (pyodide-engineer, Poppy)

Read-only peer review for browser portability (Pyodide 314.0.8 / Python 3.14.2 / built-in nltk 3.9.4) and NLTK correctness. Reviewed at the working-tree state of 2026-12-01; `site/py/pipeline/*.py` are byte-identical to `pipeline/*.py` (`cmp`).

## Verdict
**Ships in the browser as-is. No blocking findings.** Four should-fix items (one is the missing in-module size guard), several nits.

## What I ran (evidence)
| Check | Command | Result |
|---|---|---|
| Unit tests | `python -m pytest -q tests/test_nltk_features.py tests/test_sections.py` | `29 passed in 0.21s` |
| Pyodide parity (QA suite) | `python -m pytest -q -m parity tests/test_parity.py` | `10 passed in 4.61s` |
| Extra edge parity (emoji + CRLF + 3 blank lines, Japanese/Greek, 19,990-char review, whitespace-only lines) | `node tests/pyodide/parity.mjs edge.json out.json` vs CPython `analyze()` | `pyodide 314.0.8 python 3.14.2 nltk 3.9.4: 4 texts`; all 4 outputs `==` CPython |
| Size headroom | `analyze()` on repeated movie_reviews text, CPython 3.13 | 20k chars 0.04 s, 200k 0.33 s, 1M 1.74 s |
| Longest library review | `max(len(movie_reviews.raw(f)))` | 14,957 chars; 0 of 2,000 files > 20,000 |
| `word_tokenize(s)` vs `word_tokenize(s, preserve_line=True)` on Punkt sentences | 300 movie_reviews files, 10,563 sentences | 0 differences |

## Portability checklist
| Item | Status |
|---|---|
| Imports: stdlib (`math`, `collections`, `re`) + `nltk` + `from . import sections` | OK (worker and parity harness install the files as the `pipeline` package, so the relative import resolves) |
| OS / process / thread / subprocess / socket calls | None |
| File I/O outside `nltk.data` | None (Punkt via `PunktTokenizer("english")` -> `punkt_tab`; stopwords; `vader_lexicon.zip`, all in the 191 KB zip) |
| 3.10-only APIs (`english-extended` stopwords, `nltk.pathsec`) | Not used |
| Python 3.14 compatibility | OK, verified in real Pyodide 3.14.2 |
| Global state | Only lazy caches (`_SIA`, `_STOP`, `_PUNKT`), allowed by our rule |
| Determinism | Sorted outputs with explicit tie-breakers; `analyze(x) == analyze(x)` tested; CPython == Pyodide on 14 inputs |
| JSON-ready, no NaN | OK (`allow_nan=False` used in tests and in the worker glue) |

## Blocking
None.

## Should-fix

### S1. No input-size guard in the module (`pipeline/nltk_features.py:165-166`)
The client (`site/pyodide-client.js:133`) and worker (`site/worker.mjs:137`) both cap at 20,000 chars, but `analyze()` itself accepts anything. `knowledge/pyodide-engineer/constraints.md` lists "Guard input size; raise `ValueError("Review too long")`" as a rule for this module, and the worker glue already maps any `ValueError` containing "too long" to the `too_long` error code (`site/worker.mjs:60`). Any future caller that skips the worker (a test harness, a new view, a direct `pyodide.runPython`) has no protection, and the output JSON grows linearly (every sentence text is repeated in `sections[].sentences[]`).

A hard default of 20,000 would be safe for today's library (max 14,957) but would break the build if a longer text (e.g. a long inaugural speech, which `docs/plan.md` T2 still uses) is ever added. So make it opt-in:
```python
MAX_CHARS = 20000

def analyze(text: str, kind: str, max_chars: int | None = None) -> dict:
    if max_chars is not None and len(text) > max_chars:
        raise ValueError("Review too long: %d characters (limit %d)" % (len(text), max_chars))
    ...
```
Apply the same parameter to `sentiment_only()`. Check the **raw** text (before `normalize`), the same string the JS side measured. Note that JS `text.length` counts UTF-16 code units and Python `len()` counts code points (an emoji counts 2 in JS, 1 in Python), so the Python check is never stricter than the client's and cannot reject something the client let through. Add a test `test_too_long_raises` (`pytest.raises(ValueError, match="too long")`). Once it lands I will pass `max_chars=20000` from the worker glue (`site/worker.mjs:58`); that change is mine, not nltk-expert's.

### S2. Collocations cross sentence and section boundaries (`pipeline/nltk_features.py:120`, fed by `:169`)
`_collocations(tokens)` builds bigrams over the flattened token list, so the last word of one sentence pairs with the first word of the next. Reproduced:
```
analyze("I watched Spielberg. Movies are fun. I watched Spielberg. Movies are long.", "review")
-> collocations: ['spielberg movies', 'watched spielberg']
```
"spielberg movies" is not a phrase in the text. Fix: build per-sentence token lists and use `BigramCollocationFinder.from_documents(sentence_token_lists)` (nltk 3.9.4 has it; it inserts no bigram across documents). The sentence lists are already computed inside `analyze()`'s list comprehension at `:168`; keep them instead of flattening immediately. Add a test with the string above asserting `"spielberg movies"` is absent.

### S3. Enforce the import rule with a test (`tests/test_nltk_features.py`, `tests/test_sections.py`)
CLAUDE.md rule 3 (stdlib + nltk only) is currently checked only by a manual `grep` in `docs/plan.md` T2. One accidental `import numpy`/`import regex as re`/`import spacy` would pass every CPython test and only fail in the browser (or in the parity test, which needs Node + network and is skipped by default). Add a cheap AST test:
```python
import ast, sys, pathlib
ALLOWED = set(sys.stdlib_module_names) | {"nltk"}
def test_browser_portable_imports():
    for f in ("pipeline/nltk_features.py", "pipeline/sections.py"):
        for node in ast.walk(ast.parse(pathlib.Path(f).read_text())):
            if isinstance(node, ast.Import):
                names = [a.name for a in node.names]
            elif isinstance(node, ast.ImportFrom):
                if node.level:  # relative: only `from . import sections`
                    assert node.module is None and [a.name for a in node.names] == ["sections"]
                    continue
                names = [node.module]
            else:
                continue
            for n in names:
                top = n.split(".")[0]
                assert top in ALLOWED and top not in {"threading", "multiprocessing", "subprocess", "socket", "concurrent"}, (f, n)
```
(Tests are QA-owned files; nltk-expert can propose it in their PR.)

### S4. Interface table in `CLAUDE.md:57,59` disagrees with the code
CLAUDE.md lists `nltk_features.analyze(text) -> dict` and `sections.split(text) -> list`; the code and `docs/plan.md:54,70` use `analyze(text, kind)` / `split(text, kind)`. Consumers reading CLAUDE.md first (rule 1) will call it wrong. Fix the table (orchestrator owns CLAUDE.md; not something any agent should edit unasked). If S1 lands, list `max_chars` too.

## Nits

- **N1** `pipeline/nltk_features.py:48`: each Punkt sentence is passed to `word_tokenize`, which runs Punkt again internally. Use `word_tokenize(sentence_text, preserve_line=True)`; I measured 0 token differences on 10,563 sentences, so output is unchanged and the redundant pass is gone.
- **N2** `pipeline/nltk_features.py:48`: `w.isalpha()` drops hyphenated words entirely: `_words("A well-made, low-budget sci-fi film.")` -> `['a', 'film']`. This follows the team convention in the `nltk-tokenizing` skill, but hyphenated compounds are common in reviews and they silently vanish from counts, richness and top words. Either document it in the About copy or keep `all(p.isalpha() for p in w.split("-"))` tokens. Decide once, since it changes numbers in `site/data/`.
- **N3** `pipeline/nltk_features.py:85-86`: when a section has fewer than 50 words, "mattr" silently becomes plain TTR (`mattr_window = n`). Correct and reported, but per-section charts then mix two metrics (e.g. `"Great.\n\nBad bad movie here."` -> `[(1.0, 1), (0.75, 4)]`). Make sure the frontend shows `mattr_window` or greys out sections with `mattr_window < 50` (handoff to frontend/ux).
- **N4** `pipeline/nltk_features.py:108`: `set(_stop())` copies the 198-word frozenset on every `_top` call (once per section + once overall). Cache the review variant (`_STOP | {"film", "movie"}`) alongside `_STOP`.
- **N5** `pipeline/nltk_features.py:151-153`: the three shares are rounded independently and can sum to 0.999 or 1.001 (the test allows +-0.002). Fine for display; mention it in the schema description so nobody asserts `== 1`.
- **N6** `pipeline/nltk_features.py:171`: `ValueError("empty")` relies on an exact-string match in the worker glue (`site/worker.mjs:59`). Works, but brittle; a module constant `EMPTY = "empty"` (and `TOO_LONG` for S1) that the glue can import would make the contract explicit.
- **N7** `pipeline/nltk_features.py:123,129`: collocation scores are rounded to 3 places before the tie-break sort, so a sub-ulp `math.log` difference between glibc (CPython) and Emscripten's libm could in theory flip an order at a rounding boundary. Not observed (parity identical on 14 inputs); just keep collocations in the parity fixtures.
- **N8** `pipeline/sections.py:16-21`: `normalize()` handles `\r\n`/`\r` but not other line breaks (` `, ` `, `\x0c`, `\x85`) that can arrive from pasted rich text; they stay inside one "line". Harmless today; optional `re.sub(r"[  \x85\x0b\x0c]", "\n", text)` before the CR handling.
- **N9** `pipeline/sections.py:53` (`split`) assumes `normalize()`d input but does not say what happens otherwise (e.g. `"a\n \nb"` is one block). The docstring says "normalize()d"; fine as long as all callers go through `analyze()`, which they do.
- **N10** `pipeline/sections.py:79-81`: equal-chunk formula `k = min(5, max(1, n // 3))` matches `docs/plan.md` and is well tested; the `"speech"`/`"lyrics"` kinds are leftovers from the old dataset plan. Harmless; keep or drop together with `KINDS` in `site/pyodide-client.js`.

## Outside this review's scope (for the owners)
- `pytest.ini` has no `pythonpath = .`, so the documented `pytest -q` (CLAUDE.md "Commands") fails with `ModuleNotFoundError: No module named 'pipeline'`; only `python -m pytest` works. Owner: qa-test-engineer.
- The local `.venv` is Python 3.13.18 while CLAUDE.md says the Netlify build is 3.12. Parity still holds (3.13 CPython == 3.14 Pyodide here), but the build pin and the dev venv should match. Owner: netlify-deploy-engineer.
