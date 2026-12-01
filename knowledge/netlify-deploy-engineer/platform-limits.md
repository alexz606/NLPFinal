# Netlify: what runs where

| Piece | Runtime (official docs) | Limits | Used by us? |
|---|---|---|---|
| **Build** | Ubuntu 24.04 ("Noble Numbat") build image; Python default `3.x`, "Any official Python version"; Node default 24; also Deno, Bun, Java, Go, Ruby | Build queue and concurrency per team plan (docs › troubleshooting). We found no build-timeout figure in the pages we read; keep builds short and check your plan | ✅ All NLTK + spaCy dataset processing |
| **Functions** | TypeScript/JavaScript; Go "use the Lambda-compatible functions API". **No Python** | Memory 1024 MB (configurable 1024–4096), sync 60 s, scheduled 30 s, background 15 min, buffered payload 6 MB, streamed 20 MB, background payload 256 KB | ❌ Not used |
| **Edge Functions** | "a secure runtime based on Deno", TypeScript/JavaScript | 20 MB compressed bundle, 512 MB memory, **50 ms CPU per request**, 40 s response-header timeout | ❌ Not used |
| **CDN / static hosting** | Serves the publish directory | "Only files in the publish directory are deployed" | ✅ `site/` |

## Consequences
- Python can only run in the **build**. A Function can't spawn `python3` either (forum: "spawn python3 ENOENT").
- Browser-side Python = Pyodide loaded from a static CDN (no server code).
- Project rule (CLAUDE.md): no outside servers or APIs.

## Sources
- https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
- https://docs.netlify.com/build/functions/overview/ and https://docs.netlify.com/build/functions/get-started/
- https://docs.netlify.com/build/functions/configuration/ (limits table)
- https://docs.netlify.com/build/edge-functions/overview/ and https://docs.netlify.com/build/edge-functions/limits/
- https://docs.netlify.com/build/configure-builds/overview/ (definitions: publish directory)
- https://answers.netlify.com/t/spawn-python3-enoent-when-running-a-python-script-in-nextjs-api/91823
