# displaCy: static visualizations at build time (spacy.io › Visualizers)

displaCy renders dependency parses (`style="dep"`), entities (`style="ent"`) and spans (`style="span"`).

## Render to a string (no server)
> "If you don't need the web server and just want to generate the markup – for example, to export it to a file or serve it in a custom way – you can use `displacy.render`. It works the same way, but returns a string containing the markup."

```python
from spacy import displacy
html = displacy.render(doc, style="ent", page=False, minify=True)
svg  = displacy.render(next(doc.sents).as_doc(), style="dep", options={"compact": True})
```
- `page=True` wraps the markup as a full HTML page; we want `page=False` to embed fragments.
- `minify=True` gives compact HTML.
- `displacy.serve(...)` starts a local web server. **Don't use it** in the build.
- Long texts: render **sentence spans** for `dep` (one SVG per sentence); the docs show `displacy.serve(sentence_spans, style="dep")`.

## Options
- Entities: `options={"ents": ["PERSON", "GPE", "NORP", "ORG"], "colors": {"PERSON": "#..."}}` restricts and recolors labels.
- Dependencies: `{"compact": True, "bg": "...", "color": "...", "distance": 120}`.

## Project use
- **Not shipped.** The contract (`docs/plan.md`) has no displaCy fields, and the frontend uses `textContent` only (`grep -rn innerHTML site` must find nothing).
- Adding it would be a plan change: a schema field in `texts/<id>.json`, a size check (fragments can be large) and an explicit exception to the no-`innerHTML` rule.

## Sources
- https://spacy.io/usage/visualizers
- https://spacy.io/api/top-level#displacy
- https://github.com/explosion/spaCy/blob/master/website/docs/usage/visualizers.mdx
