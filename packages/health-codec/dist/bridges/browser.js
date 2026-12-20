// src/bridges/browser.ts
function createBrowserGatewaySession(options) {
  if (typeof options.streamId !== "string" || !options.streamId.length || options.streamId.length > 1024) throw new Error("Configured gateway streamId required");
  const worker = new Worker(options.workerUrl ?? new URL("../workers/gateway-browser.js", import.meta.url), { type: "module", name: "health-codec-native-gateway" });
  let nextId = 0, closed = false, pending;
  const close = (error = new Error("Browser gateway session closed")) => {
    if (closed) return;
    closed = true;
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(error);
      pending = void 0;
    }
    worker.terminate();
  };
  worker.onmessage = (event) => {
    const message = event.data, p = pending;
    if (!p || p.id !== message.id) return;
    pending = void 0;
    clearTimeout(p.timer);
    if (message.error) {
      const { message: text, code } = message.error;
      p.reject(Object.assign(new Error(text), typeof code === "string" ? { code } : {}));
      close();
    } else p.resolve(message.result);
  };
  worker.onerror = () => close(new Error("Browser gateway worker failed"));
  worker.onmessageerror = () => close(new Error("Browser gateway worker message failed"));
  const request = (op, payload = {}) => {
    if (closed) return Promise.reject(new Error("Browser gateway session closed"));
    if (pending) return Promise.reject(new Error("Browser gateway request already pending"));
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => close(new Error("Browser gateway worker deadline exceeded")), options.timeoutMs ?? 1e4);
      pending = { id, resolve, reject, timer };
      try {
        worker.postMessage({ id, op, ...payload });
      } catch (error) {
        pending = void 0;
        clearTimeout(timer);
        reject(error);
      }
    });
  };
  const ready = request("init", { options: { url: options.url, token: options.token, timeoutMs: options.timeoutMs }, streamId: options.streamId, processing: options.processing });
  void ready.catch(() => {
  });
  return {
    ready,
    get closed() {
      return closed;
    },
    async read(preset) {
      await ready;
      return request("read", preset === void 0 ? {} : { preset });
    },
    /** Pull once and return both views of the same batch. Shares the cursor and filter state with read(). */
    async readWithRaw(preset) {
      await ready;
      return request("readWithRaw", preset === void 0 ? {} : { preset });
    },
    async clockCorrection() {
      await ready;
      return request("clockCorrection");
    },
    async clock() {
      await ready;
      return request("clock");
    },
    async hasConsumers() {
      await ready;
      return request("hasConsumers");
    },
    async push(batch) {
      await ready;
      return request("push", { batch });
    },
    async insertMarker(value, preset) {
      await ready;
      return request("insertMarker", { value, ...preset === void 0 ? {} : { preset } });
    },
    close() {
      close();
    }
  };
}
export {
  createBrowserGatewaySession
};
