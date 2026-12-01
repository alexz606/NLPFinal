# requirements.txt (pip docs › Requirements File Format; Repeatable Installs)

## Format essentials
- One requirement per line; `#` starts a comment.
- Pin with `==` (pip docs › Repeatable installs: "Pinning refers to using the `==` operator to require the package to be a specific version").
- Direct references (PEP 508): `name @ https://...` — the pip docs' example is `urllib3 @ https://github.com/urllib3/urllib3/archive/refs/tags/1.26.8.zip`. We use this for the spaCy model wheel.
- `-r other-requirements.txt` includes another file (for `requirements-dev.txt`: `-r requirements.txt` + test tools).
- Hash-checking mode (`--hash=sha256:...`, `--require-hashes`) gives the strongest reproducibility but makes upgrades harder. Optional for this project.

## Our files
```text
# requirements.txt (Netlify installs this automatically)
nltk==3.9.4          # must equal Pyodide 314.0.8's built-in nltk
spacy==3.8.18
en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
jsonschema==4.26.0   # build.py validates its output, so this is a runtime build dependency
```
```text
# requirements-dev.txt (local + CI only)
-r requirements.txt
pytest==9.2.0
```
Owner of both files: netlify-deploy-engineer. Python: `PYTHON_VERSION = "3.13"` (venv 3.13.18). In this sandbox, never `pip install`; use `.venv`.
spaCy pulls in its own dependencies (thinc, blis, cymem, preshed, murmurhash, srsly, numpy, pydantic, ...). Running `pip freeze` once and recording the full set in `constraints.txt` keeps transitive versions fixed: `pip install -r requirements.txt -c constraints.txt`.

## spaCy's guidance
spacy.io › Models › production: pipeline packages "are valid Python packages, you can add them to your application's `requirements.txt`", and pip's format "supports both package names to download via a PyPi server, as well as direct URLs."

## Sources
- https://pip.pypa.io/en/stable/reference/requirements-file-format/
- https://pip.pypa.io/en/stable/topics/repeatable-installs/
- https://spacy.io/usage/models#production
- https://docs.netlify.com/build/configure-builds/manage-dependencies/#python
