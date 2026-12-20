// src/integrations/haply/connection.ts
import { HaplyError as HaplyError4 } from "./haply.js";

// src/integrations/haply/connection-options.ts
import { HaplyError as HaplyError3 } from "./haply.js";

// src/local/haptics-request.ts
function assertHapticsSignal(value, error) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error();
}
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/haply/input.ts
import { HaplyError } from "./haply.js";
import { HaplyError as HaplyError2 } from "./haply.js";
var fail = (code) => {
  throw new HaplyError(code);
};
var fields = (v, keys) => hapticsFields(v, keys, () => new HaplyError("input"));
var bound = (v, d, max) => {
  const n = v === void 0 ? d : v;
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 1 && n <= max ? n : fail("input");
};
function limits(input = {}) {
  const o = fields(input, ["maxBytes", "maxValues", "maxDepth", "maxValidationSteps"]);
  return { maxBytes: bound(o.maxBytes, 1048576, 16777216), maxValues: bound(o.maxValues, 65536, 1048576), maxDepth: bound(o.maxDepth, 32, 128), maxValidationSteps: bound(o.maxValidationSteps, 1048576, 16777216) };
}
var prototype = Object.getPrototypeOf(Uint8Array.prototype);
var intrinsic = (key) => Object.getOwnPropertyDescriptor(prototype, key).get;
var tag = intrinsic(Symbol.toStringTag);
var bufferOf = intrinsic("buffer");
var offsetOf = intrinsic("byteOffset");
var sizeOf = intrinsic("byteLength");
var encoder = new TextEncoder();
var decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function identifier(v) {
  return typeof v === "string" && v.length > 0 && v.length <= 1024 && !/[\x00-\x1f\x7f]/.test(v) ? v : fail("format");
}

// src/integrations/haply/connection-options.ts
import { haplyProbe } from "./haply.js";
var bad = (code) => {
  throw new HaplyError3(code);
};
var number = (v, d, min, max) => {
  const n = v === void 0 ? d : v;
  return typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max ? n : bad("input");
};
function endpoint(input, protocols) {
  if (typeof input !== "string") return bad("input");
  let url;
  try {
    url = new URL(input);
  } catch {
    return bad("input");
  }
  if (!protocols.includes(url.protocol) || !url.hostname || url.username || url.password || url.search || url.hash || url.pathname !== "/") return bad("input");
  return url;
}
var baseKeys = ["url", "expectedServiceVersion", "fetch", "socketFactory", "signal", "timeoutMs", "closeTimeoutMs", "maxVersionBytes", "maxSendBytes", "maxBytes", "maxValues", "maxDepth", "maxValidationSteps", "onObservation"];
function snapshotHaplyOptions(input, mode) {
  const o = fields(input, [...baseKeys, ...mode === "state" ? ["selection", "endpointAccess", "configurationPolicy"] : ["serviceUrl", "serviceWideAccess", "maxQueuedEvents", "maxQueuedEventBytes"]]), url = endpoint(o.url, ["ws:", "wss:"]);
  if (typeof o.expectedServiceVersion !== "string" || !/^3\.5\.(?:0|[1-9]\d*)(?:-[\da-zA-Z.-]+)?(?:\+[\da-zA-Z.-]+)?$/.test(o.expectedServiceVersion)) return bad("input");
  for (const key of ["fetch", "socketFactory", "onObservation"]) if (o[key] !== void 0 && typeof o[key] !== "function") return bad("input");
  assertHapticsSignal(o.signal, () => new HaplyError3("input"));
  const decode = limits(Object.fromEntries(["maxBytes", "maxValues", "maxDepth", "maxValidationSteps"].filter((k) => o[k] !== void 0).map((k) => [k, o[k]])));
  let service, selection;
  if (mode === "state") {
    if (o.endpointAccess !== true || o.configurationPolicy !== void 0 && !["pin", "follow"].includes(o.configurationPolicy)) return bad("input");
    const s = fields(o.selection, ["family", "deviceId"]);
    haplyProbe(s);
    selection = Object.freeze({ family: s.family, deviceId: identifier(s.deviceId) });
    service = new URL(url);
    service.protocol = url.protocol === "wss:" ? "https:" : "http:";
  } else {
    if (o.serviceWideAccess !== true) return bad("input");
    service = endpoint(o.serviceUrl, ["http:", "https:"]);
    if (service.hostname !== url.hostname || service.protocol === "https:" !== (url.protocol === "wss:")) return bad("input");
  }
  return Object.freeze({
    mode,
    url: url.href,
    serviceUrl: service.href,
    versionUrl: new URL("version", service).href,
    expectedServiceVersion: o.expectedServiceVersion,
    fetch: o.fetch,
    socketFactory: o.socketFactory,
    signal: o.signal,
    observer: o.onObservation,
    selection,
    configurationPolicy: o.configurationPolicy ?? "pin",
    decode,
    timeoutMs: number(o.timeoutMs, 1e4, 1, 3e5),
    closeTimeoutMs: number(o.closeTimeoutMs, 2e3, 1, 3e4),
    maxVersionBytes: number(o.maxVersionBytes, 16384, 256, 1048576),
    maxSendBytes: number(o.maxSendBytes, 65536, 128, 1048576),
    maxQueuedEvents: mode === "events" ? number(o.maxQueuedEvents, 32, 1, 4096) : 1,
    maxQueuedEventBytes: mode === "events" ? number(o.maxQueuedEventBytes, 1048576, 32, 33554432) : decode.maxBytes
  });
}

// src/integrations/haply/connection.ts
import { decodeHaplyFrame, decodeHaplyEvent, haplyProbe as haplyProbe2, encodeHaplyCommand } from "./haply.js";
import { decodeHaplyHttpResponse } from "./haply.js";
var ownedSockets = /* @__PURE__ */ new WeakSet();
var bad2 = (code) => {
  throw new HaplyError4(code);
};
function deferred() {
  let resolve, reject;
  const promise = new Promise((r, j) => {
    resolve = r;
    reject = j;
  });
  void promise.catch(() => {
  });
  return { promise, resolve, reject };
}
function same(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
}
async function connect(c) {
  const fetcher = c.fetch ?? globalThis.fetch, factory = c.socketFactory ?? (typeof globalThis.WebSocket === "function" ? (url) => new globalThis.WebSocket(url) : void 0);
  if (typeof fetcher !== "function" || !factory) return bad2("unsupported");
  if (c.signal?.aborted) return bad2("aborted");
  const life = new AbortController(), startup = deferred(), ended = deferred(), waiters = /* @__PURE__ */ new Set();
  let socket, owned = false, socketClosed = false, closed = false, opened = false, factoryPending = false, factoryFailed = false, busy = false, waiting;
  let closing, cleanup = null, lastFailure = null, closeTimer;
  let version, versionRaw, inventory, configuration, sessionId;
  let received = 0, delivered = 0, probes = 0, head = 0, size = 0, wireBytes = 0, fetchBody, reader;
  const queue = new Array(c.maxQueuedEvents);
  const receipts = /* @__PURE__ */ new WeakMap();
  const encodedProbe = c.selection ? encodeHaplyCommand(haplyProbe2(c.selection), c.decode) : void 0;
  const probe = encodedProbe ? new TextDecoder().decode(encodedProbe) : void 0, probeBytes = encodedProbe?.byteLength ?? 0;
  function release() {
    if (owned && socket && socketClosed) {
      ownedSockets.delete(socket);
      owned = false;
    }
  }
  function detach() {
    if (!socket) return;
    for (const [type, listener] of [["open", onOpen], ["message", onMessage], ["error", onError], ["close", onClose]]) socket.removeEventListener(type, listener);
  }
  function finishClose(forced) {
    if (cleanup) return;
    clearTimeout(closeTimer);
    cleanup = Object.freeze({ forced, transportClosed: !socket || socketClosed, reason: lastFailure ?? "closed", outputDispatched: false });
    if (socketClosed) detach();
    release();
    ended.resolve(cleanup);
  }
  function close(code = "closed") {
    if (closing) return closing;
    closed = true;
    lastFailure ??= code;
    closing = ended.promise;
    c.signal?.removeEventListener("abort", onAbort);
    const error = new HaplyError4(lastFailure);
    for (const reject of [...waiters]) reject(error);
    startup.reject(error);
    waiting?.reject(error);
    waiting = void 0;
    queue.fill(void 0);
    head = size = wireBytes = 0;
    life.abort();
    try {
      void (reader ? reader.cancel() : fetchBody?.cancel())?.catch(() => {
      });
    } catch {
    }
    if (!socket && !factoryPending || socketClosed) {
      finishClose(factoryFailed);
      return closing;
    }
    socket?.removeEventListener("message", onMessage);
    socket?.removeEventListener("open", onOpen);
    closeTimer = setTimeout(() => finishClose(true), c.closeTimeoutMs);
    if (socket) try {
      socket.close(1e3, "health-codec");
    } catch {
      finishClose(true);
    }
    return closing;
  }
  function fault(code) {
    void close(code);
  }
  const onAbort = () => fault("aborted");
  c.signal?.addEventListener("abort", onAbort, { once: true });
  if (c.signal?.aborted) fault("aborted");
  function bounded(task, timeout, signal) {
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        waiters.delete(cancel);
        error ? reject(error) : resolve(value);
      };
      const cancel = (error) => finish(error), abort = () => {
        finish(new HaplyError4("aborted"));
        fault("aborted");
      };
      const timer = timeout === void 0 ? void 0 : setTimeout(() => {
        finish(new HaplyError4("deadline"));
        fault("deadline");
      }, timeout);
      waiters.add(cancel);
      signal?.addEventListener("abort", abort, { once: true });
      void task.then((v) => finish(void 0, v), (e) => {
        const error = e instanceof HaplyError4 ? e : new HaplyError4("source");
        finish(error);
        fault(error.code);
      });
      if (closed) finish(new HaplyError4(lastFailure ?? "closed"));
      else if (signal?.aborted) abort();
    });
  }
  function selected(frame) {
    const packet = frame.packet;
    if (packet.session_id !== sessionId && sessionId !== void 0) return bad2("identity");
    const rows = packet[c.selection.family];
    if (!Array.isArray(rows)) return bad2("identity");
    const row = rows.find((v) => v.device_id === c.selection.deviceId);
    if (!row) return bad2("identity");
    const config = row.config;
    if (config) {
      if (configuration && c.configurationPolicy === "pin" && !same(configuration, config)) return bad2("identity");
      configuration = config;
    }
    return row;
  }
  function enqueue(value) {
    const bytes = value.raw.bytes.byteLength;
    if (size === queue.length || wireBytes + bytes > c.maxQueuedEventBytes) return bad2("capacity");
    queue[(head + size) % queue.length] = value;
    size++;
    wireBytes += bytes;
  }
  function shift() {
    const value = queue[head];
    queue[head] = void 0;
    head = (head + 1) % queue.length;
    size--;
    wireBytes -= value.raw.bytes.byteLength;
    return value;
  }
  function onOpen() {
    if (closed) return;
    if (socket.url !== c.url || socket.protocol !== "") fault("identity");
    else {
      opened = true;
      if (c.mode === "events") startup.resolve();
    }
  }
  function onMessage(event) {
    if (closed) return;
    const receivedTimeMs = Date.now();
    try {
      if (!opened || socket.readyState !== 1 || socket.url !== c.url || socket.protocol !== "") return bad2("identity");
      const input = typeof event.data === "string" ? event.data : event.data instanceof ArrayBuffer ? new Uint8Array(event.data) : bad2("format");
      if (c.mode === "events") {
        const value = decodeHaplyEvent(input, c.decode);
        if (received === Number.MAX_SAFE_INTEGER) return bad2("capacity");
        received++;
        if (waiting) {
          const q = waiting;
          waiting = void 0;
          q.resolve(value);
        } else enqueue(value);
        return;
      }
      let frame = decodeHaplyFrame(input, { ...c.decode, kind: inventory ? "update" : "inventory" });
      if (inventory && ["inverse3", "verse_grip", "wireless_verse_grip", "custom_verse_grip"].some((k) => frame.packet[k]?.some((row) => Object.hasOwn(row, "config")))) frame = decodeHaplyFrame(input, { ...c.decode, kind: "inventory" });
      selected(frame);
      if (received === Number.MAX_SAFE_INTEGER) return bad2("capacity");
      received++;
      receipts.set(frame, { sequence: received, receivedTimeMs });
      if (!inventory) {
        inventory = frame;
        sessionId = frame.packet.session_id;
        startup.resolve();
        return;
      }
      if (waiting) {
        const q = waiting;
        waiting = void 0;
        q.resolve(frame);
      } else if (frame.kind === "inventory") enqueue(frame);
      else bad2("source");
    } catch (e) {
      fault(e instanceof HaplyError4 ? e.code : "source");
    }
  }
  function onError() {
    if (!closed) fault("source");
  }
  function onClose() {
    socketClosed = true;
    release();
    if (!closed) fault("closed");
    else finishClose(false);
    if (cleanup) detach();
  }
  async function readVersion() {
    const pending = Promise.resolve().then(() => fetcher(c.versionUrl, { method: "GET", credentials: "omit", cache: "no-store", redirect: "error", signal: life.signal, headers: { Accept: "application/json" } }));
    void pending.then((response2) => {
      if (closed) try {
        void response2.body?.cancel().catch(() => {
        });
      } catch {
      }
    }, () => {
    });
    const response = await pending;
    if (closed) return bad2(lastFailure ?? "closed");
    fetchBody = response.body;
    if (response.status !== 200 || response.redirected || response.url && response.url !== c.versionUrl) return bad2("source");
    if (!fetchBody) return bad2("source");
    reader = fetchBody.getReader();
    let data = new Uint8Array(Math.min(1024, c.maxVersionBytes)), length = 0, count = 0;
    try {
      for (; ; ) {
        if (++count > 1024) return bad2("capacity");
        const part = await reader.read();
        if (closed) return bad2(lastFailure ?? "closed");
        if (part.done) break;
        if (!(part.value instanceof Uint8Array) || length + part.value.byteLength > c.maxVersionBytes) return bad2("capacity");
        if (length + part.value.length > data.length) {
          const next = new Uint8Array(Math.min(c.maxVersionBytes, Math.max(length + part.value.length, data.length * 2)));
          next.set(data.subarray(0, length));
          data = next;
        }
        data.set(part.value, length);
        length += part.value.length;
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
      }
      reader = void 0;
    }
    const reply = decodeHaplyHttpResponse("getVersion", 200, data.subarray(0, length), { ...c.decode, maxBytes: c.maxVersionBytes });
    if (reply.kind !== "success" || reply.packet.project_version !== c.expectedServiceVersion) return bad2("identity");
    version = reply.packet;
    versionRaw = reply.raw;
  }
  async function start() {
    await readVersion();
    if (closed) return bad2(lastFailure ?? "closed");
    factoryPending = true;
    let candidate;
    try {
      candidate = factory(c.url);
    } catch {
      factoryFailed = true;
      factoryPending = false;
      if (closed) finishClose(true);
      return bad2("source");
    }
    factoryPending = false;
    if (!candidate || typeof candidate !== "object" || ownedSockets.has(candidate) || candidate.readyState !== 0 || candidate.url !== c.url || typeof candidate.send !== "function" || typeof candidate.close !== "function" || typeof candidate.addEventListener !== "function" || typeof candidate.removeEventListener !== "function") return bad2("input");
    ownedSockets.add(candidate);
    owned = true;
    socket = candidate;
    socket.addEventListener("close", onClose);
    socket.addEventListener("error", onError);
    socket.addEventListener("open", onOpen);
    socket.addEventListener("message", onMessage);
    socket.binaryType = "arraybuffer";
    if (closed) {
      try {
        socket.close(1e3, "health-codec");
      } catch {
        finishClose(true);
      }
      return bad2(lastFailure ?? "closed");
    }
    await startup.promise;
  }
  try {
    await bounded(start(), c.timeoutMs);
    if (closed) bad2(lastFailure ?? "closed");
  } catch (e) {
    const result = await close(e instanceof HaplyError4 ? e.code : "source");
    const failure = e instanceof HaplyError4 ? e : new HaplyError4("source");
    Object.defineProperty(failure, "closeResult", { value: result, enumerable: false });
    throw failure;
  }
  async function read(signal) {
    assertHapticsSignal(signal, () => new HaplyError4("input"));
    if (closed) return bad2(lastFailure ?? "closed");
    if (signal?.aborted) return bad2("aborted");
    if (busy) return bad2("busy");
    busy = true;
    const task = async () => {
      let value;
      if (size) value = shift();
      else {
        const pending = waiting = deferred();
        if (c.mode === "state") {
          if (socket.readyState !== 1) return bad2("closed");
          if (!Number.isSafeInteger(socket.bufferedAmount) || socket.bufferedAmount < 0 || socket.bufferedAmount + probeBytes > c.maxSendBytes) return bad2("capacity");
          if (closed) return bad2(lastFailure ?? "closed");
          probes++;
          socket.send(probe);
        }
        value = await pending.promise;
      }
      const receipt = receipts.get(value);
      const reading = c.mode === "events" ? value : Object.freeze({ family: c.selection.family, device: selected(value), configuration, sequence: receipt.sequence, receivedTimeMs: receipt.receivedTimeMs, frame: value });
      if (c.observer) {
        const observed = Promise.resolve().then(() => c.observer(reading, { signal: life.signal })).catch(() => bad2("callback"));
        await (c.mode === "events" ? bounded(observed, c.timeoutMs) : observed);
      }
      if (closed) return bad2(lastFailure ?? "closed");
      delivered++;
      return reading;
    };
    try {
      return await bounded(task(), c.mode === "events" ? void 0 : c.timeoutMs, signal);
    } finally {
      busy = false;
    }
  }
  const api = Object.freeze({ get inventory() {
    return inventory;
  }, get versionRaw() {
    return versionRaw;
  }, get lastCloseResult() {
    return cleanup;
  } });
  return Object.freeze({
    get closed() {
      return closed;
    },
    closedPromise: ended.promise,
    read,
    close: () => close(),
    api,
    status: () => Object.freeze({ closed, received, delivered, probes, queued: size, queuedWireBytes: wireBytes, busy, lastFailure, cleanup }),
    profile: () => c.mode === "state" ? Object.freeze({ protocol: "haply-inverse-3.5", mode: "monitoring", endpoint: c.url, selection: c.selection, sessionId, service: version, configuration, configurationPolicy: c.configurationPolicy, rawScope: "whole-endpoint" }) : Object.freeze({ protocol: "haply-inverse-3.5", mode: "service-events", endpoint: c.url, serviceEndpoint: c.serviceUrl, service: version, rawScope: "service-wide" })
  });
}
async function connectHaply(options) {
  return await connect(snapshotHaplyOptions(options, "state"));
}
async function connectHaplyEvents(options) {
  return await connect(snapshotHaplyOptions(options, "events"));
}
export {
  connectHaply,
  connectHaplyEvents
};
