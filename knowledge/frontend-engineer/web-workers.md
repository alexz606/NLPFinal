# Using the Pyodide worker from the page (MDN › Using Web Workers)

- "Data is sent between workers and the main thread via a system of messages — both sides send their messages using the `postMessage()` method, and respond to messages via the `onmessage` event handler."
- "When a message is passed between the main thread and worker, it is copied or 'transferred' (moved), not shared." Send plain objects only.
- Workers can't touch the DOM.
- Pyodide 314 needs a **module worker**: `new Worker("/worker.mjs", { type: "module" })`.

## Client wrapper (promise per request, matched by id; the pattern in Pyodide's `workerApi.mjs`)
```js
// site/pyodide-client.js
let worker, nextId = 1;
const pending = new Map();
export function onProgress(cb) { progressCb = cb; }
let progressCb = () => {};

function ensureWorker() {
  if (worker) return worker;
  worker = new Worker("/worker.mjs", { type: "module" });
  worker.onmessage = ({ data }) => {
    if (data.type === "progress") return progressCb(data);
    const p = pending.get(data.id); if (!p) return;
    pending.delete(data.id);
    data.type === "result" ? p.resolve(data.data) : p.reject(new Error(data.message));
  };
  worker.onerror = (e) => { for (const p of pending.values()) p.reject(e); pending.clear(); };
  return worker;
}

export function analyze(text) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ensureWorker().postMessage({ id, type: "analyze", text });
  });
}
```

## UX rules
- Create the worker when the Analyze view opens, so loading starts while the user types.
- Show progress messages from the worker in a `role="status"` region.
- Disable the Analyze button until text is non-empty; keep it enabled during loading (requests queue in the worker).
- If `typeof WebAssembly === "undefined"`, show "Live analysis needs a browser with WebAssembly" and hide the form.

## Sources
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- https://pyodide.org/en/stable/usage/webworker.html
