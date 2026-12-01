# Deploy Previews and build troubleshooting

## Deploy Previews (docs › Deploy Previews)
> "Deploy Previews allow you and your team to preview, review, and experience changes to any part of your site without having to publish them to production."

By default Netlify builds a Deploy Preview when you "open pull / merge requests in a connected site repository from GitHub" (also GitLab, Bitbucket, Azure DevOps). Each PR gets its own URL, and the Netlify Drawer lets reviewers comment on it.

Our use:
- Every PR must have a green Deploy Preview before merge.
- QA runs Playwright end-to-end and axe checks against the preview URL.
- `[context.deploy-preview]` can use a smaller dataset sample for faster PR builds.

## Build troubleshooting (docs › Troubleshooting tips)
- Read the build log top to bottom: dependency install happens before your command.
- "Team queue": builds wait when concurrent builds exceed the team's capacity. "Context queue": builds in the same deploy context queue behind each other.
- Very many files make deploys slow. We publish ~200 review JSON files plus a few assets, which is fine.
- Common failures for us:
  | Symptom | Likely cause |
  |---|---|
  | `ERROR: Could not find a version that satisfies ... en_core_web_sm` | Model listed by name instead of the wheel URL |
  | `LookupError: Resource punkt_tab not found` | `NLTK_DATA` not set for the pipeline step, or the downloader step skipped |
  | Python version mismatch | `runtime.txt` with a `python-` prefix, or a conflicting UI setting (`netlify.toml` wins) |
  | Page 404 for `/data/...` | Output written outside `site/` (the publish dir) |

## Sources
- https://docs.netlify.com/deploy/deploy-types/deploy-previews/
- https://docs.netlify.com/build/configure-builds/troubleshooting-tips/
