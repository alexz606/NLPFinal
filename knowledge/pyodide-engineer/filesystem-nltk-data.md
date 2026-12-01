# Pyodide filesystem and NLTK data

## The virtual filesystem (pyodide.org › Dealing with the file system)
> "Pyodide includes a file system provided by Emscripten. In JavaScript, the Pyodide file system can be accessed through `pyodide.FS` which re-exports the Emscripten File System API."

- It's in memory (MEMFS). It starts empty apart from Python itself and is lost on page reload.
- From Python, use normal file APIs (`pathlib`, `open`). From JS: `pyodide.FS.writeFile(path, data)`, `pyodide.FS.readFile(path, { encoding: "utf8" })`.
- The home directory is `/home/pyodide`.

## Unpacking archives (`pyodide.unpackArchive`)
From the API source (`src/js/api.ts`):
- `buffer`: "The archive as an `ArrayBuffer` or `TypedArray`." (A Node `Buffer` is rejected; wrap it in `Uint8Array`.)
- `format`: any `shutil.unpack_archive` format: `'zip'`, `'tar'`, `'gztar'`, `'bztar'`, `'wheel'` (synonyms like `'tar.gz'` accepted).
- `options.extractDir`: target directory, default is the working directory.

```js
const buf = await (await fetch(new URL("./pyodide/nltk_data.zip", import.meta.url))).arrayBuffer();   // relative, as in site/worker.mjs
pyodide.unpackArchive(buf, "zip", { extractDir: "/home/pyodide" });
// → /home/pyodide/nltk_data/{tokenizers/punkt_tab/english, corpora/stopwords/english, sentiment/vader_lexicon.zip}
```
```python
import nltk
nltk.data.path.insert(0, "/home/pyodide/nltk_data")
```

## Building the zip (in the Netlify build)
```bash
python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site
```
- Entries under `nltk_data/`: `tokenizers/punkt_tab/english/**`, `corpora/stopwords/english`, `sentiment/vader_lexicon.zip`. No READMEs, no other languages, no corpora.
- Verified size: about **191 KB** (329 KB unpacked); budget 1 MB (`MAX_ZIP_BYTES`). The earlier all-language zip was 4.5 MB. Works in CPython and Pyodide.
- Deterministic: sorted entries, `ZipInfo` date 1980-01-01, `create_system=3`, mode `0o100644`, deflate level 9. Two runs give the same `sha256sum`.
- The bundler also copies `pipeline/{__init__,sections,nltk_features}.py` to `site/py/pipeline/` and writes `files.json` (the one list of shipped modules; the worker and `smoke.mjs` read it). The worker writes them to `/home/pyodide/pipeline/`.

## Caching between visits
MEMFS doesn't persist. The browser HTTP cache keeps the zip and the CDN packages, so second visits are fast. IDBFS persistence is possible but not needed.

## Sources
- https://pyodide.org/en/stable/usage/file-system.html
- https://pyodide.org/en/stable/usage/api/js-api.html#pyodide.unpackArchive
- https://github.com/pyodide/pyodide/blob/main/src/js/api.ts
- https://emscripten.org/docs/api_reference/Filesystem-API.html
