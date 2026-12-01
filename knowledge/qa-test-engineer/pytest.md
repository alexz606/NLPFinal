# pytest essentials (docs.pytest.org)

## Getting started
- Install: `pip install -U pytest` (put the pinned version in `requirements-dev.txt`).
- pytest finds `test_*.py` files and `test_*` functions; use plain `assert` (pytest rewrites it to show values on failure).
- Run quietly: `pytest -q`; one test: `pytest tests/test_x.py::test_name`.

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
| `test_sections.py` | paragraph rule, equal-chunk rule, 1-sentence input, empty input raises |
| `test_nltk_features.py` | token/type counts on a hand-counted text; MATTR window edge cases; VADER signs; collocation filters |
| `test_spacy_features.py` | entity grouping, pronoun chunks dropped, lemma list is lowercase alpha |
| `test_schema.py` | every generated JSON file validates |
| `test_golden.py` | one review's JSON equals `tests/golden/<id>.json` |
| `test_eval.py` | accuracy within ±0.01 of 0.635 / 0.679 / 0.612 |

## Sources
- https://docs.pytest.org/en/stable/getting-started.html
- https://docs.pytest.org/en/stable/how-to/fixtures.html
- https://docs.pytest.org/en/stable/how-to/parametrize.html
- https://docs.pytest.org/en/stable/reference/reference.html#pytest-approx
- https://docs.pytest.org/en/stable/how-to/tmp_path.html
- https://docs.pytest.org/en/stable/how-to/skipping.html
