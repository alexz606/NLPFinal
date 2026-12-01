---
name: netlify-static-hosting-headers
description: "Netlify static hosting details: custom headers in netlify.toml, cache-control defaults, deploy previews per pull request. Use when setting headers, caching or reviewing a deploy preview."
user-invocable: false
---

# Netlify static hosting headers

- Netlify's default for static files: `Cache-Control: public, max-age=0, must-revalidate` (browser revalidates; CDN caches until next deploy).
- Headers in `netlify.toml` with `[[headers]] for = "/data/*" [headers.values] Cache-Control = "public, max-age=300"`.
- `nltk_data.zip` changes rarely: `max-age=86400` is fine; don't mark it `immutable` unless the filename has a content hash.
- `.wasm` files come from the Pyodide CDN, not from us, so we don't need to set the wasm MIME type ourselves.
- Every pull request gets a Deploy Preview URL; QA runs Playwright against it.

## Deeper reference
- [`knowledge/netlify-deploy-engineer/headers-caching.md`](../../../knowledge/netlify-deploy-engineer/headers-caching.md)
- [`knowledge/netlify-deploy-engineer/deploy-previews.md`](../../../knowledge/netlify-deploy-engineer/deploy-previews.md)

## Sources
- https://docs.netlify.com/manage/routing/headers/
- https://docs.netlify.com/build/caching/caching-overview/
- https://docs.netlify.com/deploy/deploy-types/deploy-previews/
