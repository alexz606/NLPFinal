# pytest essentials (docs.pytest.org)

## Getting started
- Install: `pip install -U pytest` (put the pinned version in `requirements-dev.txt`).
- pytest finds `test_*.py` files and `test_*` functions; use plain `assert` (pytest rewrites it to show values on failure).
- Run quietly: `python -m pytest tests -q` (venv active, `NLTK_DATA=$PWD/nltk_data`); one test: `python -m pytest tests/test_x.py::test_name`. `pytest.ini` sets `pythonpath = .`, so `import pipeline` works.

## Fixtures (How-to › fixtures)
```python
import pytest, spacy
@pytest.fixture(scope="session")
def nlp():
    return spacy.load("en_core_web_sm")      # load once per test session
```
- Request a fixture by naming it as a parameter.
- `scope="session"` for expensive objects (spaCy model, VADER analyzer); default scope is per test.
- `tmp_path` gives a fresh temporary directory (`pathlib.Path`) per test.

## Parametrize (How-to › parametrize)
```python
@pytest.mark.parametrize("text,sign", [
    ("I loved it.", 1), ("Worst ending ever.", -1), ("The plot was not good.", -1),
])
def test_vader_sign(sia, text, sign):
    assert (sia.polarity_scores(text)["compound"] > 0) == (sign > 0)
```

## Floats
`assert value == pytest.approx(0.5994, abs=1e-4)` (`pytest.approx` in the API reference; `rel=` and `abs=` tolerances).

## Skipping
`@pytest.mark.skipif(condition, reason=...)` only for platform limits, never to hide a failure (How-to › skipping).

## What to test here
| Test file | Checks |
|---|---|
| `test_sections.py` (nltk-expert) | offset invariant, paragraph/stanza rule, chunk formula, lyrics lines, empty text |
| `test_nltk_features.py` (nltk-expert) | counts on a hand-counted text; MATTR < 50 words; label thresholds; collocation filters |
| `test_spacy_features.py` (spacy-expert) | section mapping, pronoun filter, aspect "amazing grace", a `source: "ruler"` entity, caps and order |
| `test_dataset.py` (dataset-curator) | manifest counts, seeded sample `200 100` twice, lyrics stanzas |
| `test_schema_fixtures.py` (build) | fixtures valid incl. live `spacy: null`; mutated copies rejected |
| `test_build.py` (build) | build runs, validates, deterministic |
| `test_evaluate.py` (evaluation) | full document 0.635, sentence_polarity 0.612, full sentence_mean within 0.02 of 0.679 |
| `test_site_data.py` (QA) | real `site/data` validates; budgets 100 KB / 80 KB / 5 MB |
| `test_portable_imports.py` | `sections.py`/`nltk_features.py` import only stdlib + nltk |
| `test_parity.py` (QA) | CPython == Pyodide (see parity-testing.md) |
| `test_about_numbers.py`, `test_live_expected.py` | numbers in `about.json` match `eval.json`; `tests/fixtures/live_expected.json` (e2e reference) equals CPython now |

## Sources
- https://docs.pytest.org/en/stable/getting-started.html
- https://docs.pytest.org/en/stable/how-to/fixtures.html
- https://docs.pytest.org/en/stable/how-to/parametrize.html
- https://docs.pytest.org/en/stable/reference/reference.html#pytest-approx
- https://docs.pytest.org/en/stable/how-to/tmp_path.html
- https://docs.pytest.org/en/stable/how-to/skipping.html
