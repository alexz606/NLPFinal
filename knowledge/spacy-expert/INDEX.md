# Knowledge: spacy-expert (Spencer)

Read this index first, then the notes your task needs. Notes are condensed from the official spaCy docs (spacy.io is built from `explosion/spaCy/website/docs/*.mdx`), the `en_core_web_sm` 3.8.0 package's own `meta.json`, and runs we verified.

| Note | Read when |
|---|---|
| [pipelines-and-models.md](pipelines-and-models.md) | **Always first.** Installing/loading the model, what's in the pipeline, batching, speed |
| [entities.md](entities.md) | People / places / groups extraction, label meanings, accuracy per label |
| [entity-ruler.md](entity-ruler.md) | Fixing systematic NER mistakes with patterns |
| [noun-chunks-lemmas.md](noun-chunks-lemmas.md) | Noun phrases and lemmas (and handing lemmas to NLTK) |
| [dependency-parsing.md](dependency-parsing.md) | Subject-verb-object, adjectives describing nouns, navigating the tree |
| [displacy.md](displacy.md) | Rendering parses/entities to static HTML/SVG at build time |

Key project facts:
- spaCy runs **only in the Netlify build** (no WebAssembly wheels exist for spaCy or its compiled dependencies).
- `movie_reviews` is all lowercase, which weakens NER (see entities.md).
- Hand lemmas to the NLTK module as `list[str]`; never make NLTK code import spaCy.
