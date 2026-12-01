# Headers and caching on Netlify

## Netlify's defaults (docs › Caching overview)
For static assets Netlify sends:
```
Cache-Control: public, max-age=0, must-revalidate
Netlify-CDN-Cache-Control: public, s-maxage=31536000, must-revalidate
```
Browsers revalidate on every request (cheap 304s); Netlify's CDN keeps the file until the next deploy invalidates it. This is safe for HTML and JSON that change with each deploy.

## Custom headers (docs › Custom headers; File-based configuration › Headers)
```toml
[[headers]]
  for = "/data/*"
  [headers.values]
    Cache-Control = "public, max-age=300"
```
- Multi-value headers use multi-line strings.
- "By default, headers set in the `netlify.toml` are global for all builds and cannot be scoped for specific branches or deploy contexts" (a `_headers` file in the publish directory is the workaround).

## MDN reference for directives
- `max-age=N`: fresh for N seconds.
- `no-cache`: store, but revalidate before each use.
- `must-revalidate`: once stale, must revalidate.
- `immutable`: "the response will not be updated while it's fresh". Only for content-hashed filenames.

## Our policy
| Path | Cache-Control | Why |
|---|---|---|
| `/*.html`, `/app.js`, `/styles.css` | Netlify default | changes each deploy |
| `/data/*` | `public, max-age=300` | regenerated each build; short cache is fine |
| `/pyodide/nltk_data.zip`, `/py/*` | `public, max-age=86400` | rarely changes; must stay in sync with `worker.mjs`, so not `immutable` |
| Pyodide core + packages | set by jsDelivr | versioned URL, long cache |

## WebAssembly MIME type
Pyodide's docs say any static host works if it "correctly sets the WASM MIME type and CORS headers". We load `.wasm` from jsDelivr, so Netlify serves no `.wasm` files.

## Sources
- https://docs.netlify.com/build/caching/caching-overview/
- https://docs.netlify.com/manage/routing/headers/
- https://docs.netlify.com/build/configure-builds/file-based-configuration/#headers
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control
- https://pyodide.org/en/stable/usage/downloading-and-deploying.html
