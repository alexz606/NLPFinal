# README, About panel, report and citations

## READMEs (GitHub Docs › About READMEs)
- A README "is often the first item a visitor will see" and should tell people why the project is useful, what they can do with it, and how to use it.
- GitHub shows `README.md` from `.github/`, the root, or `docs/` (first found in that order).
- Relative links and image paths in a README resolve against the file's location in the repo.

### Our README outline
1. One-paragraph summary + live Netlify link + screenshot.
2. How it works: build-time NLTK + spaCy → static JSON; browser Pyodide + NLTK for live analysis (diagram).
3. Run locally (build, serve, test commands; the sequence in `docs/plan.md` §8).
3a. **Deploy to Netlify** (heading exactly this; the Resources page links `#deploy-to-netlify`).
4. Results: VADER accuracy table, link to `docs/report.md`.
5. Limitations.
6. Data & credits (inaugural public domain, songs public domain and hand-typed, CC BY 4.0 attribution text from `../dataset-curator/licensing.md`, Chart.js MIT).
7. Team (the agent roster) and course info.

## Citation file (GitHub Docs › About CITATION files)
A `CITATION.cff` file in the root makes GitHub show "Cite this repository" in APA and BibTeX. Optional for a course project; useful to credit the datasets in a references section either way.

## Licensing the repo (GitHub Docs › Licensing a repository)
Without a license, default copyright applies. If the team wants others to reuse the code, add `LICENSE` (e.g. MIT). Dataset licenses are separate and must be credited regardless.

## Final report (`docs/report.md`) outline
Problem → data (with licenses) → method (NLTK vs spaCy roles, sections, metrics) → architecture (Netlify constraint) → evaluation (numbers + error analysis) → limitations → future work → references.

## Writing rules
Plain sentences, metric defined before it's used, numbers with n and dataset, limitations near the top, every external claim linked.

## Sources
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-citation-files
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository
