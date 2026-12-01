---
name: pytest-testing
description: "Python tests with pytest: layout, fixtures, parametrize, approx, markers. Use when writing or running tests for pipeline code."
user-invocable: false
---

# Pytest testing

- Tests in `tests/`, files `test_*.py`, plain `assert`. `pytest.ini` sets `testpaths = tests` and `pythonpath = .`; run `python -m pytest tests -q` with the venv active and `NLTK_DATA=$PWD/nltk_data`.
- One test file per owner module: `test_sections.py`, `test_nltk_features.py`, `test_spacy_features.py`, `test_dataset.py`, `test_build.py`, `test_evaluate.py`, `test_schema_fixtures.py`, `test_site_data.py`, `test_parity.py`, `test_portable_imports.py`.
- Session-scoped fixtures for expensive objects: `@pytest.fixture(scope="session")` for `load_nlp()` and the VADER analyzer.
- `@pytest.mark.parametrize` for many small cases; floats with `pytest.approx(x, abs=1e-4)`.
- Write output to `tmp_path`, never to `site/data/` (only the build owner and QA write there).
- Skips only for platform limits with a reason (the `parity` marker needs Node + CDN; `OFFLINE=1`). Never skip or loosen a test to get green.

## Deeper reference
- [`knowledge/qa-test-engineer/pytest.md`](../../../knowledge/qa-test-engineer/pytest.md)

## Sources
- https://docs.pytest.org/en/stable/getting-started.html
- https://docs.pytest.org/en/stable/how-to/fixtures.html
