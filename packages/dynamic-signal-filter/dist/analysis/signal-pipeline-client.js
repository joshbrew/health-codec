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
export {
  createSignalPipelineClient
};
