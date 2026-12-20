// src/analysis/client.ts
function createEventAnalyzerClient(transport, timeoutMs = 12e4) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3e5) throw new RangeError("Invalid analyzer timeout");
  let id = 0, closed = false, pending;
  const stop = (error) => {
    if (closed) return;
    closed = true;
    const job = pending;
    pending = void 0;
    if (job) {
      clearTimeout(job.timer);
      job.reject(error);
    }
    unlisten();
    transport.terminate();
  };
  let unlisten = () => {
  };
  const detach = transport.listen((message) => {
    if (!pending || pending.id !== message.id || closed) return;
    const job = pending;
    pending = void 0;
    clearTimeout(job.timer);
    message.error ? job.reject(new Error(message.error)) : job.resolve(message.result);
  }, () => stop(new Error("Analysis worker failed")));
  unlisten = detach;
  if (closed) detach();
  function request(command) {
    if (closed) return Promise.reject(new Error("Analyzer is closed"));
    if (pending) return Promise.reject(new Error("Analyzer busy; await the current operation"));
    return new Promise((resolve, reject) => {
      const requestId = ++id;
      pending = { id: requestId, resolve: (value) => resolve(value), reject, timer: setTimeout(() => stop(new Error("Analysis timed out; create a new analyzer")), timeoutMs) };
      try {
        transport.post({ id: requestId, command });
      } catch {
        stop(new Error("Could not send analysis data"));
      }
    });
  }
  return {
    /** Hydrate optional GPU/ONNX inspection from pipeline weights without fitting twice. */
    loadPrepared: (prepared) => request({ kind: "load-prepared", prepared }),
    register: (recordings) => request({ kind: "register", recordings }),
    simulate: (options = {}) => request({ kind: "simulate", options }),
    train: (annotations, options) => request({ kind: "train", annotations, options }),
    scan: (recordingIds, options = {}) => request({ kind: "scan", recordingIds, options, backend: options.backend, ortModuleUrl: options.ortModuleUrl }),
    preview: (recordingId, channelKeys) => request({ kind: "preview", recordingId, channelKeys }),
    model: () => request({ kind: "model" }),
    exportOnnx: () => request({ kind: "export-onnx" }),
    close: () => stop(new Error("Analyzer closed"))
  };
}

// src/analysis/signal-pipeline-client.ts
async function createSignalPipelineClient(transport, options, timeoutMs = 12e4) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3e5) {
    transport.terminate();
    throw Error("Invalid pipeline timeout");
  }
  let sequence = 0, closed = false, pending, detach = () => {
  };
  function stop(error) {
    if (closed) return;
    closed = true;
    const job = pending;
    pending = void 0;
    if (job) {
      clearTimeout(job.timer);
      job.reject(error);
    }
    detach();
    transport.terminate();
  }
  const unlisten = transport.listen(
    (message) => {
      if (closed || pending?.id !== message.id) return;
      const job = pending;
      pending = void 0;
      clearTimeout(job.timer);
      message.error ? job.reject(Error(message.error)) : job.resolve(message.result);
    },
    () => stop(Error("Signal pipeline worker failed"))
  );
  detach = unlisten;
  if (closed) unlisten();
  function request(command) {
    if (closed) return Promise.reject(Error("Signal pipeline is closed"));
    if (pending) return Promise.reject(Error("Signal pipeline busy; await the current operation"));
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending = {
        id,
        resolve: (value) => resolve(value),
        reject,
        timer: setTimeout(
          () => stop(Error("Signal pipeline timed out; create a new handle")),
          timeoutMs
        )
      };
      try {
        transport.post({ id, command });
      } catch {
        stop(Error("Could not send signal pipeline data"));
      }
    });
  }
  try {
    await request({ kind: "create", options });
  } catch (error) {
    stop(Error("Could not initialize signal pipeline"));
    throw error;
  }
  const api = {
    fit: (recordings, labels) => request({ kind: "fit", recordings, labels }),
    process: (recording, options2) => request({ kind: "process", recording, options: options2 }),
    push: (recording, options2) => request({ kind: "push", recording, options: options2 }),
    export: () => request({ kind: "export" }),
    resetStream: async () => {
      await request({ kind: "reset" });
    },
    async read(source, onResult, options2 = {}) {
      const { signal, ...run } = options2;
      for await (const chunk of source) {
        if (signal?.aborted) break;
        await onResult(await api.push(chunk, run));
      }
    },
    close: () => stop(Error("Signal pipeline closed"))
  };
  return api;
}

// src/analysis/browser.ts
function createBrowserEventAnalyzer(options = {}) {
  if (options.timeoutMs !== void 0 && (!Number.isSafeInteger(options.timeoutMs) || options.timeoutMs < 1 || options.timeoutMs > 3e5)) throw new RangeError("Invalid analyzer timeout");
  const worker = new Worker(options.workerUrl ?? new URL("./event-worker.js", import.meta.url), { type: "module", name: "health-codec-events" });
  return createEventAnalyzerClient({
    post: (message) => worker.postMessage(message),
    terminate: () => worker.terminate(),
    listen(received, failed) {
      const onMessage = (event) => received(event.data), onError = () => failed(new Error("Event worker failed"));
      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", onError);
      worker.addEventListener("messageerror", onError);
      return () => {
        worker.removeEventListener("message", onMessage);
        worker.removeEventListener("error", onError);
        worker.removeEventListener("messageerror", onError);
      };
    }
  }, options.timeoutMs);
}
function createBrowserSignalPipeline(options, workerOptions = {}) {
  const worker = new Worker(workerOptions.workerUrl ?? new URL("./signal-worker.js", import.meta.url), { type: "module", name: "health-codec-signal-pipeline" });
  return createSignalPipelineClient({
    post: (message) => worker.postMessage(message),
    terminate: () => worker.terminate(),
    listen(received, failed) {
      const message = (event) => received(event.data), error = () => failed(Error("Signal pipeline worker failed"));
      worker.addEventListener("message", message);
      worker.addEventListener("error", error);
      worker.addEventListener("messageerror", error);
      return () => {
        worker.removeEventListener("message", message);
        worker.removeEventListener("error", error);
        worker.removeEventListener("messageerror", error);
      };
    }
  }, options, workerOptions.timeoutMs);
}
export {
  createBrowserEventAnalyzer,
  createBrowserSignalPipeline,
  createEventAnalyzerClient
};
