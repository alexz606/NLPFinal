# Knowledge: qa-test-engineer (Quinn)

Read this index first. Notes are condensed from the pytest docs (`pytest-dev/pytest/doc`), Playwright docs (`microsoft/playwright/docs/src`), and our verified Pyodide run.

| Note | Read when |
|---|---|
| [parity-testing.md](parity-testing.md) | **Always first.** Build-vs-browser parity: the test only this project needs |
| [pytest.md](pytest.md) | Python unit, schema and golden-file tests |
| [playwright.md](playwright.md) | End-to-end browser tests against a local server or deploy preview |
| [axe-accessibility.md](axe-accessibility.md) | Automated accessibility scans |
| [performance.md](performance.md) | Load-time and size checks |

Test layers:
| Layer | Tool | Files |
|---|---|---|
| NLTK/spaCy/dataset/build/eval functions | pytest | `tests/test_*.py` (owners write their own) |
| Generated JSON + budgets | pytest + jsonschema | `tests/test_site_data.py`, `tests/test_schema_fixtures.py` |
| Browser-portable imports | pytest (AST) | `tests/test_portable_imports.py` |
| Determinism | build twice + `sha256sum` | `docs/plan.md` §8 |
| Parity CPython ↔ Pyodide | pytest driving Node + `pyodide` npm package | `tests/test_parity.py`, `tests/pyodide/parity.mjs`, `tests/fixtures/parity_inputs.json` |
| UI flows, a11y, headers | Playwright library + axe under `node --test` | `e2e/*.test.mjs` |

Full local run: `docs/plan.md` §8. CDN-dependent tests skip only with `OFFLINE=1`. Peer review of your suite: `docs/reviews/netlify-deploy-engineer-on-qa-test-engineer.md`.
