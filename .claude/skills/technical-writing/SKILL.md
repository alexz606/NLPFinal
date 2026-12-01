---
name: technical-writing
description: "Writing READMEs, in-app explanations, the About-the-model panel and the final report in plain language with sources. Use when writing any user-facing or project documentation."
user-invocable: false
---

# Technical writing

- Lead with what the reader needs; one idea per paragraph; short sentences.
- Define every metric in one plain sentence before showing the number.
- State limitations honestly: VADER is about 0.63-0.68 accurate on movie reviews (n = 200 headline, so give the interval); it was built for social-media text, not speeches or poetry; the small spaCy model mislabels some entities; song texts are hand-typed.
- Cite sources with links; credit datasets per their licenses.
- README sections: what it is, live link, how it works (build vs browser), run locally, a section headed exactly "Deploy to Netlify", data & credits, limitations. Take numbers from the real `eval.json`.

## Deeper reference
- [`knowledge/evaluation-docs-analyst/readme-citation.md`](../../../knowledge/evaluation-docs-analyst/readme-citation.md)

## Sources
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes
