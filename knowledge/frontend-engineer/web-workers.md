# Using the Pyodide worker from the page (MDN › Using Web Workers)

- "Data is sent between workers and the main thread via a system of messages — both sides send their messages using the `postMessage()` method, and respond to messages via the `onmessage` event handler."
- "When a message is passed between the main thread and worker, it is copied or 'transferred' (moved), not shared." Send plain objects only.
- Workers can't touch the DOM.
- Pyodide 314 needs a **module worker** (`{ type: "module" }`).

## Client API you call (`site/pyodide-client.js`, owner pyodide-engineer)
```js
const c = await import("../pyodide-client.js");      // dynamic import, Analyze view only
c.MAX_CHARS;                                          // 20000 (code points)
c.isSupported();                                      // false → show the WebAssembly message, hide the form
c.warmUp(onProgress);                                 // call when the Analyze view opens
const result = await c.analyzeText(text, kind, onProgress);   // kind: "speech" | "lyrics" | "review"
// rejects with Error whose .code is wasm_unsupported | load_failed | empty | too_long | python_error
```
- The client creates the worker lazily (`new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" })`), one per page, and matches responses by `id` (the pattern in Pyodide's `workerApi.mjs`).
- `onProgress` gets `{stage, pct, message}` with stages `pyodide`, `nltk`, `data`, `module`, `analyze`.
- Render `result` with the same `lib/panels.js` as built texts; `result.spacy` is `null`, so show the `spacy-unavailable` panel.

## UX rules
- Call `warmUp()` when the Analyze view opens, so loading starts while the user types.
- Show progress messages in the `analyze-status` region (`role="status"`, `aria-live="polite"`).
- Disable the Analyze button until text is non-empty; keep it enabled during loading (requests queue in the worker).
- If `isSupported()` is false, show the WebAssembly message and hide the form.
- Check length against `MAX_CHARS` before sending; show `too_long` and `empty` errors in `analyze-error`.

## Sources
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- https://pyodide.org/en/stable/usage/webworker.html
