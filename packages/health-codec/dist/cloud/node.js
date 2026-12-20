// src/cloud/node.mjs
import { Worker } from "node:worker_threads";
import { isAbsolute } from "node:path";
import { CloudError } from "./helpers.js";
var int = (value, min, max) => {
  if (!Number.isInteger(value) || value < min || value > max) throw new CloudError("invalid-input");
  return value;
};
async function createNodeCloudStore(options) {
  if (!options || typeof options.path !== "string" || options.path !== ":memory:" && !isAbsolute(options.path) || !(options.encryptionKey instanceof Uint8Array) || options.encryptionKey.length !== 32) throw new CloudError("invalid-input");
  const settings = {
    path: options.path,
    encryptionKey: new Uint8Array(options.encryptionKey),
    maxAccounts: int(options.maxAccounts ?? 1e3, 1, 1e5),
    maxJobs: int(options.maxJobs ?? 1e4, 1, 1e5),
    maxRecords: int(options.maxRecords ?? 1e5, 1, 1e7),
    maxRecordBytes: int(options.maxRecordBytes ?? 268435456, 1024, 1099511627776),
    maxEvents: int(options.maxEvents ?? 1e4, 1, 1e6),
    maxOAuthTransactions: int(options.maxOAuthTransactions ?? 128, 1, 1e4)
  };
  const maxPending = int(options.maxPendingRequests ?? 64, 1, 256), timeout = int(options.operationTimeoutMs ?? 5e3, 100, 6e4);
  const worker = new Worker(new URL("./store-worker.js", import.meta.url), { workerData: settings, name: "health-codec-cloud-store" });
  settings.encryptionKey.fill(0);
  const pending = /* @__PURE__ */ new Map();
  let sequence = 0, closed = false, closing;
  let readyResolve, readyReject;
  const ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  const fail = () => {
    if (closed) return;
    closed = true;
    readyReject(new CloudError("store"));
    for (const item of pending.values()) {
      clearTimeout(item.timer);
      item.reject(new CloudError("store"));
    }
    pending.clear();
    void worker.terminate();
  };
  const startup = setTimeout(fail, timeout);
  worker.on("error", fail);
  worker.on("exit", () => {
    if (!closed) fail();
  });
  worker.on("message", (message) => {
    if (message?.type === "ready") {
      clearTimeout(startup);
      readyResolve();
      return;
    }
    if (message?.type === "failed") {
      clearTimeout(startup);
      fail();
      return;
    }
    const item = pending.get(message?.id);
    if (!item) return;
    pending.delete(message.id);
    clearTimeout(item.timer);
    if (message.ok) item.resolve(message.value);
    else item.reject(new CloudError(["invalid-input", "forbidden", "stale", "capacity", "protocol"].includes(message.code) ? message.code : "store"));
  });
  const invoke = (operation, input) => {
    if (closed || closing && operation !== "close") return Promise.reject(new CloudError("closed"));
    if (pending.size >= maxPending) return Promise.reject(new CloudError("capacity"));
    return new Promise((resolve, reject) => {
      const id = ++sequence, timer = setTimeout(fail, timeout);
      pending.set(id, { resolve, reject, timer });
      try {
        worker.postMessage({ id, operation, input });
      } catch {
        clearTimeout(timer);
        pending.delete(id);
        reject(new CloudError("invalid-input"));
      }
    });
  };
  try {
    await ready;
  } catch (error) {
    clearTimeout(startup);
    await worker.terminate();
    throw error;
  }
  return Object.freeze({ invoke, close() {
    if (!closing) closing = (async () => {
      if (closed) return;
      try {
        await invoke("close", {});
      } finally {
        closed = true;
        await worker.terminate();
        for (const item of pending.values()) {
          clearTimeout(item.timer);
          item.reject(new CloudError("closed"));
        }
        pending.clear();
      }
    })();
    return closing;
  } });
}
export {
  createNodeCloudStore
};
