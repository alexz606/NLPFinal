# Dependency parsing (spacy.io › Linguistic Features › Dependency Parsing)

spaCy's parser assigns each token a syntactic head and a relation label. It also sets sentence boundaries (`doc.sents`) and powers `doc.noun_chunks`.

## Token attributes
| Attribute | Meaning |
|---|---|
| `token.dep_` | relation to the head (`nsubj`, `dobj`, `amod`, `prep`, `pobj`, `ROOT`, ...) |
| `token.head` | the governing token |
| `token.children`, `.lefts`, `.rights` | direct dependents |
| `token.subtree` | the token and everything below it |
| `token.n_lefts`, `token.n_rights` | counts of left/right children |

## Navigating (from the docs)
- Finding a verb with a subject: go **from below**. Iterate tokens, find `dep_ == "nsubj"`, and take `.head` (the docs label this "good"; searching from the verb down is "less good").
- `doc.sents` comes from the parse.

## What ships: aspects
`extract` builds **aspects**: noun chunks whose root is NOUN/PROPN with at least one `amod` adjective (or VBG/VBN participle) child, plus conjuncts, plus `acomp` of a copular verb (`be, seem, become, remain, look, feel, sound`) whose `nsubj` is the root. `aspect` = compound children + root lemma; `phrase` = most frequent modifier + aspect ("amazing grace"). Cap 20. Subject-verb-object triples below are background, not shipped.

## Background: features for reviews
```python
def svo(doc):
    for tok in doc:
        if tok.dep_ in ("nsubj", "nsubjpass") and tok.head.pos_ in ("VERB", "AUX"):
            verb = tok.head
            objs = [c for c in verb.children if c.dep_ in ("dobj", "attr", "acomp")]
            for o in objs or [None]:
                yield tok.lemma_.lower(), verb.lemma_.lower(), (o.lemma_.lower() if o else None)

def described(doc):
    # adjectives describing nouns: "brilliant performance", "weak script"
    return [(c.lemma_.lower(), t.lemma_.lower()) for t in doc if t.pos_ == "NOUN"
            for c in t.children if c.dep_ == "amod"]
```
Verified on *"Jack Nicholson delivers a brilliant performance, but the weak script hurts the film. I loved the music."*:
`svo` → `(nicholson, deliver, performance), (script, hurt, film), (i, love, music)`; `described` → `(brilliant, performance), (weak, script)`.

- Adjective-noun pairs are a strong review signal (which aspects were praised or criticised). Combine with VADER valence of the adjective for an "aspects" panel (stretch goal).
- Entity context: `ent.root.head.lemma_` (e.g. "nicholson" → "deliver").

## Accuracy
en_core_web_sm 3.8.0: UAS 0.918, LAS 0.899 (on cased news/web text). Expect worse on lowercased `movie_reviews` and on poetry (inverted word order in hymns).

## Sources
- https://spacy.io/usage/linguistic-features#dependency-parse
- https://spacy.io/api/token
- https://github.com/explosion/spaCy/blob/master/website/docs/usage/linguistic-features.mdx
