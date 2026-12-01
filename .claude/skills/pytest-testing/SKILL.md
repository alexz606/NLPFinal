---
name: pytest-testing
description: "Python tests with pytest: layout, fixtures, parametrize, approx, golden files. Use when writing or running tests for pipeline code."
user-invocable: false
---

# Pytest testing

- Tests in `tests/`, files `test_*.py`, plain `assert`. Run `pytest -q`.
- Session-scoped fixtures for expensive objects: `@pytest.fixture(scope="session")` for `spacy.load(...)` and the VADER analyzer.
- `@pytest.mark.parametrize` for many small cases (negation, caps, "but").
- Floats: `pytest.approx(x, abs=1e-4)`.
- Golden files: snapshot one review's JSON in `tests/golden/`, and compare after build changes.
- Write temp files with the `tmp_path` fixture.

## Deeper reference
- [`knowledge/qa-test-engineer/pytest.md`](../../../knowledge/qa-test-engineer/pytest.md)

## Sources
- https://docs.pytest.org/en/stable/getting-started.html
- https://docs.pytest.org/en/stable/how-to/fixtures.html
