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
export {
  createEventAnalyzerClient
};
