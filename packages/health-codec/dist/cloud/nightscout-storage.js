// src/integrations/nightscout/cloud/nightscout-storage.ts
import { CloudError, parseCloudJson } from "./helpers.js";
import { cleanNightscout, nightscoutCollection, nightscoutIdentifier, nightscoutInstanceId, nightscoutServerUrl } from "./nightscout.js";
var bound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new CloudError("invalid-input");
  return n;
};
function createNightscoutStorageStream(options) {
  const base = nightscoutServerUrl(options.serverUrl, options.allowHttpLoopback), target = options.targetUserId, secret = options.accessToken;
  if (typeof target !== "string" || !target.length || target.length > 256 || typeof secret !== "string" || !secret.length || secret.length > 16384 || /\s/.test(secret) || !Array.isArray(options.collections) || !options.collections.length || typeof options.socketFactory !== "function" || typeof options.onChange !== "function" || typeof options.onReconcile !== "function" || typeof options.onError !== "function" || options.includeDocuments !== void 0 && typeof options.includeDocuments !== "boolean") throw new CloudError("invalid-input");
  const requested = options.collections.map(nightscoutCollection);
  if (new Set(requested).size !== requested.length) throw new CloudError("invalid-input");
  const capacity = bound(options.maxQueue ?? 64, 1, 4096), maxBytes = bound(options.maxEventBytes ?? 1024 * 1024, 128, 4 * 1024 * 1024), timeout = bound(options.acknowledgementTimeoutMs ?? 1e4, 10, 6e4);
  const encoder = new TextEncoder(), now = options.now ?? Date.now;
  let state = "idle", socket, timer, epoch = 0, draining = false, granted = [], instance = "";
  let reconciling = false;
  const queue = [], listeners = /* @__PURE__ */ new Map();
  let resolveStart, rejectStart;
  function stop() {
    if (state === "closed") return;
    state = "closed";
    epoch++;
    clearTimeout(timer);
    timer = void 0;
    queue.length = 0;
    options.signal?.removeEventListener("abort", abort);
    if (socket) {
      for (const [event2, fn] of listeners) socket.off(event2, fn);
      listeners.clear();
      socket.disconnect();
      socket = void 0;
    }
    rejectStart?.(new CloudError("closed"));
    resolveStart = void 0;
    rejectStart = void 0;
  }
  function fail(code) {
    if (state === "closed") return;
    rejectStart?.(new CloudError(code));
    rejectStart = void 0;
    stop();
    try {
      options.onError(new CloudError(code));
    } catch {
    }
  }
  function abort() {
    fail("closed");
  }
  async function drain() {
    if (draining || reconciling || state !== "ready") return;
    draining = true;
    try {
      while (queue.length && state === "ready" && !reconciling) await options.onChange(queue.shift());
    } catch {
      fail("protocol");
    } finally {
      draining = false;
      if (queue.length && state === "ready" && !reconciling) void drain();
    }
  }
  function event(kind, input) {
    if (state !== "ready") return;
    try {
      const encoded = JSON.stringify(input);
      if (encoded === void 0 || encoder.encode(encoded).length > maxBytes) throw new CloudError("capacity");
      const value = parseCloudJson(encoded);
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new CloudError("protocol");
      const collection = nightscoutCollection(value.colName);
      if (!granted.includes(collection)) throw new CloudError("forbidden");
      const raw = value.doc;
      if (kind !== "delete" && (!raw || typeof raw !== "object" || Array.isArray(raw))) throw new CloudError("protocol");
      const identifier = nightscoutIdentifier(kind === "delete" ? value.identifier : raw.identifier ?? raw._id);
      const time = bound(now(), 0, Number.MAX_SAFE_INTEGER);
      if (queue.length >= capacity) throw new CloudError("capacity");
      queue.push({ kind, collection, identifier, receivedTimeMs: time, source: { transport: "cloud", providerUserId: instance, targetUserId: target, serverUrl: base }, ...options.includeDocuments && kind !== "delete" ? { document: cleanNightscout(raw) } : {} });
      void drain();
    } catch (e) {
      fail(e instanceof CloudError && e.code === "capacity" ? "capacity" : e instanceof CloudError && e.code === "forbidden" ? "forbidden" : "protocol");
    }
  }
  return Object.freeze({
    async start() {
      if (state !== "idle") throw new CloudError("invalid-input");
      if (options.signal?.aborted) {
        stop();
        throw new CloudError("closed");
      }
      state = "connecting";
      instance = await nightscoutInstanceId(base, options.allowHttpLoopback);
      if (state === "closed") throw new CloudError("closed");
      const pending = new Promise((resolve, reject) => {
        resolveStart = resolve;
        rejectStart = reject;
      });
      const listen = (name, fn) => {
        listeners.set(name, fn);
        socket.on(name, fn);
      };
      try {
        socket = options.socketFactory(new URL(base).origin + "/storage", { path: new URL(base).pathname.replace(/\/$/, "") + "/socket.io", forceNew: true, multiplex: false, autoConnect: false, transports: ["websocket"], reconnection: true, reconnectionAttempts: 5, reconnectionDelay: 1e3, reconnectionDelayMax: 3e4, randomizationFactor: 0.5, timeout });
        listen("connect", () => {
          if (state === "closed") return;
          state = "connecting";
          const current = ++epoch;
          let acknowledged = false;
          clearTimeout(timer);
          timer = setTimeout(() => fail("transient"), timeout);
          try {
            socket.emit("subscribe", { accessToken: secret, collections: [...requested] }, (result) => {
              if (current !== epoch || state === "closed" || acknowledged) return;
              acknowledged = true;
              clearTimeout(timer);
              timer = void 0;
              try {
                const raw = result;
                if (raw?.success !== true || !Array.isArray(raw.collections) || !raw.collections.length) throw new CloudError("forbidden");
                const accepted = raw.collections.map(nightscoutCollection);
                if (new Set(accepted).size !== accepted.length || accepted.some((c) => !requested.includes(c))) throw new CloudError("forbidden");
                granted = accepted;
                state = "ready";
                reconciling = true;
                timer = setTimeout(() => fail("deadline"), timeout);
                void Promise.resolve().then(() => options.onReconcile(Object.freeze([...granted]))).then(() => {
                  if (current !== epoch || state === "closed") return;
                  clearTimeout(timer);
                  timer = void 0;
                  reconciling = false;
                  resolveStart?.(Object.freeze([...granted]));
                  resolveStart = void 0;
                  rejectStart = void 0;
                  void drain();
                }, () => {
                  if (current === epoch) fail("protocol");
                });
              } catch {
                fail("forbidden");
              }
            });
          } catch {
            fail("transient");
          }
        });
        listen("disconnect", () => {
          if (state === "closed") return;
          epoch++;
          state = "connecting";
          reconciling = false;
          queue.length = 0;
          clearTimeout(timer);
          timer = setTimeout(() => fail("transient"), 18e4);
        });
        listen("connect_error", () => {
          if (state === "closed") return;
          state = "connecting";
          if (!timer) timer = setTimeout(() => fail("transient"), 18e4);
        });
        for (const kind of ["create", "update", "delete"]) listen(kind, (v) => event(kind, v));
        options.signal?.addEventListener("abort", abort, { once: true });
        if (options.signal?.aborted) abort();
        else {
          timer = setTimeout(() => fail("transient"), timeout);
          socket.connect();
        }
      } catch {
        fail("transient");
      }
      return pending;
    },
    stop,
    status: () => Object.freeze({ state, queued: queue.length, collections: Object.freeze([...granted]) })
  });
}
export {
  createNightscoutStorageStream
};
