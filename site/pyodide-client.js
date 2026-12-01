// Main-thread client for the NLTK-in-Pyodide module worker (site/worker.mjs).
// Owner: pyodide-engineer. Protocol: docs/plan.md section 5.
//
// Exports:
//   MAX_CHARS, KINDS, UNSUPPORTED_MESSAGE   (MAX_CHARS counts Unicode code points: [...text].length)
//   isSupported(): boolean
//   warmUp(onProgress?) -> Promise<versions>        versions = {pyodide, python, nltk}
//   analyzeText(text, kind, onProgress?) -> Promise<liveResult>
// Rejections are Error objects with .code in
//   "wasm_unsupported" | "load_failed" | "empty" | "too_long" | "python_error".
// onProgress receives {stage, pct, message}; stage is
//   "pyodide" | "nltk" | "data" | "module" | "analyze".
//
// The worker is created lazily on the first warmUp()/analyzeText() call (never on
// page load), one per page. Importing this file costs nothing.

export const MAX_CHARS = 20000;
export const KINDS = Object.freeze(["speech", "lyrics", "review"]);
export const UNSUPPORTED_MESSAGE =
  "Live analysis needs a browser with WebAssembly and module Web Workers. " +
  "The built-in library texts still work.";

const LOAD_STAGES = new Set(["pyodide", "nltk", "data", "module"]);

let worker = null;
let nextId = 1;
const pending = new Map(); // id -> {resolve, reject, onProgress}

function codedError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

export function isSupported() {
  return (
    typeof WebAssembly === "object" &&
    typeof WebAssembly.instantiate === "function" &&
    typeof Worker === "function"
  );
}

function failAll(code, message) {
  for (const p of pending.values()) p.reject(codedError(code, message));
  pending.clear();
}

function resetWorker() {
  if (worker) worker.terminate();
  worker = null;
}

function callProgress(cb, data) {
  if (typeof cb !== "function") return;
  try {
    cb({ stage: data.stage, pct: data.pct, message: data.message });
  } catch (e) {
    console.error("pyodide-client: onProgress callback threw", e);
  }
}

function onMessage({ data }) {
  if (!data || typeof data !== "object") return;
  if (data.type === "progress") {
    // Loading progress goes to every waiting request (a request queued behind
    // warmUp() still wants to see the download); "analyze" progress only to its own.
    if (LOAD_STAGES.has(data.stage)) {
      for (const p of pending.values()) callProgress(p.onProgress, data);
    } else {
      const p = pending.get(data.id);
      if (p) callProgress(p.onProgress, data);
    }
    return;
  }
  const p = pending.get(data.id);
  if (!p) return;
  pending.delete(data.id);
  if (data.type === "ready") p.resolve(data.versions);
  else if (data.type === "result") p.resolve(data.data);
  else if (data.type === "error") {
    p.reject(codedError(data.code || "python_error", data.message || "Analysis failed"));
    // A failed load leaves a half-initialised Pyodide: start fresh next time.
    if (data.code === "load_failed" || data.code === "wasm_unsupported") {
      failAll(data.code, data.message || "Loading failed");
      resetWorker();
    }
  } else p.reject(codedError("python_error", `Unexpected worker message type "${data.type}"`));
}

function ensureWorker() {
  if (worker) return worker;
  // Module worker: Pyodide 314 ships pyodide.asm.mjs, classic workers are unsupported.
  worker = new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" });
  worker.onmessage = onMessage;
  worker.onerror = (event) => {
    // Fires when the worker script itself cannot load (e.g. no module-worker support).
    if (event && typeof event.preventDefault === "function") event.preventDefault();
    const detail = event && event.message ? `: ${event.message}` : "";
    failAll("load_failed", `The analysis worker failed to start${detail}`);
    resetWorker();
  };
  worker.onmessageerror = () => {
    failAll("python_error", "The analysis worker sent a message that could not be read");
  };
  return worker;
}

function send(msg, onProgress) {
  if (!isSupported()) {
    return Promise.reject(codedError("wasm_unsupported", UNSUPPORTED_MESSAGE));
  }
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress });
    try {
      ensureWorker().postMessage({ id, ...msg });
    } catch (e) {
      pending.delete(id);
      resetWorker();
      reject(codedError("load_failed", `Could not start the analysis worker: ${e && e.message ? e.message : e}`));
    }
  });
}

export function warmUp(onProgress) {
  return send({ type: "init" }, onProgress);
}

export function analyzeText(text, kind, onProgress) {
  if (typeof text !== "string" || text.trim() === "") {
    return Promise.reject(codedError("empty", "Please enter some text to analyze."));
  }
  const nChars = [...text].length; // code points, the same unit as Python len()
  if (nChars > MAX_CHARS) {
    return Promise.reject(
      codedError("too_long", `Text is ${nChars.toLocaleString()} characters; the limit is ${MAX_CHARS.toLocaleString()}.`),
    );
  }
  if (!KINDS.includes(kind)) {
    return Promise.reject(codedError("python_error", `Unknown text kind "${kind}"; use one of ${KINDS.join(", ")}.`));
  }
  return send({ type: "analyze", text, kind }, onProgress);
}
