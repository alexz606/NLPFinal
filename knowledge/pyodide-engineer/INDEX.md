# Knowledge: pyodide-engineer (Poppy)

Read this index first. Notes are condensed from the official Pyodide docs (pyodide.org is built from `pyodide/pyodide/docs/`), its changelog and API source, plus a test we ran in Node with the real Pyodide.

| Note | Read when |
|---|---|
| [verified-test.md](verified-test.md) | **Always first.** What we proved works, what fails, Node harness gotchas |
| [loading-pyodide.md](loading-pyodide.md) | Loading Pyodide from the CDN, version pinning, what changed in 314.x |
| [packages-micropip.md](packages-micropip.md) | `loadPackage` vs `micropip`, why nltk comes from `loadPackage` |
| [web-worker.md](web-worker.md) | Running Pyodide in a module Web Worker; message protocol |
| [filesystem-nltk-data.md](filesystem-nltk-data.md) | Getting `nltk_data.zip` into Pyodide's virtual filesystem |
| [constraints.md](constraints.md) | What Python can't do in WebAssembly (threads, sockets, OS calls) |

Your files (`docs/plan.md` §2, §3.7, §5): `site/worker.mjs`, `site/pyodide-client.js`, `pipeline/bundle_pyodide.py`, `tests/pyodide/{package.json,package-lock.json,smoke.mjs}`. QA owns `tests/pyodide/parity.mjs`.

Related: `../nltk-expert/versions-and-pyodide-parity.md`, `../frontend-engineer/web-workers.md`, `../qa-test-engineer/parity-testing.md`.
