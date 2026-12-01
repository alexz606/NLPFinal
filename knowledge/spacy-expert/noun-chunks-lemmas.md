# Noun chunks and lemmas

## Noun chunks (spacy.io › Linguistic Features › Noun chunks)
> "Noun chunks are 'base noun phrases' – flat phrases that have a noun as their head. You can think of noun chunks as a noun plus the words describing the noun – for example, 'the lavish green grass' or 'the world's largest tech fund'."

```python
doc = nlp("Autonomous cars shift insurance liability toward manufacturers")
for chunk in doc.noun_chunks:
    print(chunk.text, chunk.root.text, chunk.root.dep_, chunk.root.head.text)
```
| Text | root.text | root.dep_ | root.head.text |
|---|---|---|---|
| Autonomous cars | cars | nsubj | shift |
| insurance liability | liability | dobj | shift |
| manufacturers | manufacturers | pobj | toward |

- `doc.noun_chunks` needs the dependency parser (it is built from the parse).
- `chunk.root` is the head noun; `chunk.root.dep_` tells you if it's a subject or object.

### Project rules
- Drop chunks whose root is a pronoun (`chunk.root.pos_ == "PRON"`: "i", "it", "you").
- Normalize for counting: drop determiners and possessive pronouns at the start, lowercase, lemmatize the root (`"the best performances"` → `"best performance"`).
- Store top 25 per text: `{"text", "count", "sections"}`, count desc then text asc.

## Lemmas (spacy.io › Linguistic Features › Lemmatization)
- English pipelines include a rule-based `Lemmatizer`: `nlp.get_pipe("lemmatizer").mode == "rule"`. It uses POS tags, so the tagger must run.
- Example from the docs: `"I was reading the paper."` → `['I', 'be', 'read', 'the', 'paper', '.']`.
- Lemma is `token.lemma_` (string).

### Handing lemmas to NLTK
`spacy_features.lemmas(doc)`: skip punctuation and spaces, `lemma = t.lemma_.lower()`, keep if `lemma.isalpha()` (stopwords kept).
The build passes it to `nltk_features.lemma_richness(lemmas)` → `{n_lemmas, n_lemma_types, ttr, root_ttr, mattr, mattr_window}`. NLTK code stays spaCy-free; live results have `lemma_richness: null`.

## Sources
- https://spacy.io/usage/linguistic-features#noun-chunks
- https://spacy.io/usage/linguistic-features#lemmatization
- https://spacy.io/api/doc#noun_chunks
