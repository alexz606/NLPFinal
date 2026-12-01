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
| Layer | Tool | Runs where |
|---|---|---|
| NLTK/spaCy functions | pytest | local + CI |
| Generated JSON | pytest + jsonschema | after build |
| Determinism | build twice + `diff -r` | CI |
| Parity CPython ↔ Pyodide | Node + `pyodide` npm package | CI |
| UI flows, a11y | Playwright + axe | local server, then deploy preview |
