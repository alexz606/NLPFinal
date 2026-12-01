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
const buf = await (await fetch("/pyodide/nltk_data.zip")).arrayBuffer();
pyodide.unpackArchive(buf, "zip", { extractDir: "/home/pyodide" });
// → /home/pyodide/nltk_data/{tokenizers/punkt_tab, corpora/stopwords, sentiment/vader_lexicon.zip}
```
```python
import nltk
nltk.data.path.insert(0, "/home/pyodide/nltk_data")
```

## Building the zip (in the Netlify build)
```bash
cd nltk_data/.. && zip -qr site/pyodide/nltk_data.zip \
  nltk_data/tokenizers/punkt_tab nltk_data/corpora/stopwords nltk_data/sentiment
```
- Verified size: **4.5 MB**. Most of it is `punkt_tab` for all languages. The `punkt_tab/english` folder alone is **248 KB** (verified; all languages = 11 MB unzipped), so shipping only English (plus `punkt_tab/README`) cuts the zip a lot. Test `sent_tokenize` after trimming.
- Skip `*.zip` duplicates of extracted folders (`corpora/stopwords.zip` etc.) except `sentiment/vader_lexicon.zip`, which NLTK reads zipped.

## Caching between visits
MEMFS doesn't persist. The browser HTTP cache keeps the zip and the CDN packages, so second visits are fast. IDBFS persistence is possible but not needed.

## Sources
- https://pyodide.org/en/stable/usage/file-system.html
- https://pyodide.org/en/stable/usage/api/js-api.html#pyodide.unpackArchive
- https://github.com/pyodide/pyodide/blob/main/src/js/api.ts
- https://emscripten.org/docs/api_reference/Filesystem-API.html
