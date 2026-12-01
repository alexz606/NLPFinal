# 02 — What spaCy does best in this app

**Role in the app:** spaCy is the *linguistic structure* layer. It handles **named entities (people, places, organizations), noun chunks, lemmas, POS tags and dependency parses**, from one `nlp(text)` call.

- Library: `spacy` **3.8.18** (PyPI, MIT, Python ≥ 3.10, < 3.16)
- Model: **`en_core_web_sm` 3.8.0** (~15 MB installed; CPU; tagger, parser, NER, lemmatizer, senter)
- Verified on 2026-12-01: `spacy.load("en_core_web_sm")` plus parsing Lincoln's 1861 inaugural (~3.6k words) took **0.75 s** on CPU.

---

## 1. Install (build time)

```text
# requirements.txt
spacy==3.8.18
en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
```

Pinning the model wheel URL in `requirements.txt` works with plain `pip install -r`. That matters because Netlify runs `pip install` for you (see 04). The `python -m spacy download` command is not needed. Models are **not on PyPI**; they're GitHub release assets.

Model choices:

| Model | Size | NER quality | Notes |
|---|---|---|---|
| `en_core_web_sm` | ~12–15 MB | Good | **Default.** Fast and fits any build. |
| `en_core_web_md` | ~40 MB | Same NER; adds word vectors | Only if we add similarity |
| `en_core_web_lg` | ~400 MB | Slightly better | Too heavy for the benefit |
| `en_core_web_trf` | ~450 MB + PyTorch | Best | Overkill; slow builds |

## 2. One pass, all features

```python
import spacy
nlp = spacy.load("en_core_web_sm")
doc = nlp(text)                         # for many texts: nlp.pipe(texts, batch_size=8)

people = [e.text for e in doc.ents if e.label_ == "PERSON"]
places = [e.text for e in doc.ents if e.label_ in ("GPE", "LOC", "FAC")]
groups = [e.text for e in doc.ents if e.label_ in ("NORP", "ORG")]
chunks = [c.text for c in doc.noun_chunks]
lemmas = [t.lemma_.lower() for t in doc if t.is_alpha and not t.is_stop]
```

### Named entities (NER): "people, places mentioned"
OntoNotes labels from `en_core_web_sm`: `PERSON, NORP (nationalities/religious/political groups), FAC, ORG, GPE (countries/cities/states), LOC (mountains, rivers, regions), PRODUCT, EVENT, WORK_OF_ART, LAW, LANGUAGE, DATE, TIME, PERCENT, MONEY, QUANTITY, ORDINAL, CARDINAL`.

App mapping: **People** = `PERSON`. **Places** = `GPE + LOC + FAC`. **Groups** = `NORP + ORG`. Optionally **Events/Laws** = `EVENT + LAW` (good for speeches).

**Verified quirks on 19th-century text (Lincoln 1861):** the model returned `Congress/ORG`, `North/LOC`, `South/LOC`, `American/NORP` correctly. But it also returned `Government/ORG`, `Executive/LOC`, `State/ORG` and `Fellow-Citizens of/ORG`, because old speeches capitalize common nouns. Mitigations:
1. Drop single-token entities that are common nouns in lowercase form (`token.lower_` appears in a small blacklist, or `nlp.vocab` stop/frequency check).
2. Add an `entity_ruler` *before* `ner` with patterns for known figures and places (e.g. `{"label":"GPE","pattern":"Union"}`), or a blocklist.
3. Merge counts by `ent.lemma_`/lowercase text, and show **mention counts and the section each appears in**.

Lyrics are harder: fewer capitals, slang, and the narrator ("I", "you") isn't an entity. Expect sparse entity lists, so make the UI handle "no people found" gracefully.

### Noun chunks: "noun phrases mentioned"
`doc.noun_chunks` gives base NPs from the dependency parse (verified example: `Fellow-Citizens, the United States, compliance, a custom, the Government`).
- Remove pronoun-only chunks (`I`, `you`, `itself`): `chunk.root.pos_ != "PRON"`.
- Normalize for counting: drop leading determiners and lemmatize the root (`" ".join(t.lemma_ for t in chunk if t.pos_ != "DET")`).
- Show "top noun phrases" per section. They work as topic keywords.

### Lemmas
`token.lemma_` uses the rule-based lemmatizer with POS context (verified: `Citizens → citizen`). Feed these lemmas to NLTK's `FreqDist` for **lemma-based vocabulary richness**, so `run/ran/running` count as one type. That's a good concrete example of the two libraries working together.

### Dependency parsing
Each token has `.dep_`, `.head` and `.children`. Uses in this app:
- **Who does what:** `nsubj` → verb → `dobj` triples (verified: `(appear, nsubj, I)`, `(address, dobj, you)`). Shows the speaker's main actions ("we shall…").
- **Entity context:** the verb an entity attaches to (`ent.root.head.lemma_`), e.g. *"America — defend, unite"*.
- **Adjectives describing entities or nouns:** `amod` children of chunk roots (e.g., "great nation", "broken heart"). Good for lyrics.
- **Visualisation:** `spacy.displacy.render(doc[sent_slice], style="dep"|"ent", page=True)` produces **static HTML/SVG at build time**, so it can be embedded in the Netlify site with no runtime Python.

### Other useful bits
- `doc.sents` comes from the parser. Use it to cross-check NLTK Punkt (a write-up point: compare boundaries).
- `token.pos_`/`tag_`: a POS-distribution chart (noun vs verb vs adjective ratio by section).
- `Matcher` / `PhraseMatcher`: rule-based patterns (e.g., repeated "I have a dream" anaphora).
- `nlp.pipe(..., n_process=1)`: batch over the whole corpus at build time.
- `doc.to_json()` / custom dict: serialise results to JSON for the static frontend.

## 3. What spaCy does *not* do (so NLTK covers it)
- No sentiment in the core (that's VADER, in NLTK).
- No collocation statistics (PMI, likelihood ratio). NLTK `collocations` handles these.
- No bundled corpora or stopword-frequency tooling comparable to NLTK's `FreqDist`.

## 4. Running spaCy *outside* a normal Python server
This decides the Netlify architecture, so the details are in [04-netlify-deployment.md](04-netlify-deployment.md). In short: **spaCy cannot be pip/micropip-installed in the browser.** It depends on compiled Cython packages (`thinc`, `blis`, `cymem`, `preshed`, `murmurhash`), and as of 2026-12-01 none of those publish WebAssembly (`pyemscripten`/`emscripten`) wheels on PyPI (we checked each package's files on PyPI). Pyodide's own PRs to add spaCy (#368, #734, #4108) were all closed. The community experiment `SyedAhkam/spacy-wasm` exists but is unmaintained. **So spaCy should run at Netlify *build* time.**

## Sources
- spaCy docs: linguistic features (NER, noun chunks, dependencies): https://spacy.io/usage/linguistic-features
- spaCy models (en_core_web_sm): https://spacy.io/models/en
- spaCy model releases: https://github.com/explosion/spacy-models/releases
- displaCy visualiser: https://spacy.io/usage/visualizers
- spaCy on PyPI: https://pypi.org/project/spacy/
- Pyodide spaCy PRs/issues: https://github.com/pyodide/pyodide/issues?q=spacy
- spacy-wasm experiment: https://github.com/SyedAhkam/spacy-wasm
