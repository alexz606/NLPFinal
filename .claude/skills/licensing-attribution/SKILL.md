---
name: licensing-attribution
description: "Licenses, citations and attribution for datasets, models and libraries used by the app. Use when adding data, writing the About page, README or report, or checking whether something may be redistributed on the public site."
user-invocable: false
---

# Licensing attribution

- `movie_reviews` and `sentence_polarity`: CC BY 4.0 (NLTK data index). Attribute Bo Pang and Lillian Lee and cite the ACL 2004 / 2005 papers.
- `vader_lexicon`: MIT (Hutto & Gilbert). NLTK: Apache-2.0. spaCy and `en_core_web_sm`: MIT (model trained on OntoNotes 5). Pyodide: MPL-2.0.
- IMDB (Maas 2011): HF license "other". Cite the paper; don't redistribute the raw dataset on the site.
- The deployed Netlify site is public redistribution. Put an "Data & credits" section in the app and a `CITATION` / credits block in the README.
- No copyrighted lyrics, scraped reviews or third-party text without a clear license.

## Deeper reference
- [`knowledge/dataset-curator/licensing.md`](../../../knowledge/dataset-curator/licensing.md)
- [`knowledge/evaluation-docs-analyst/readme-citation.md`](../../../knowledge/evaluation-docs-analyst/readme-citation.md)

## Sources
- https://creativecommons.org/licenses/by/4.0/
- https://github.com/nltk/nltk_data/blob/gh-pages/index.xml
