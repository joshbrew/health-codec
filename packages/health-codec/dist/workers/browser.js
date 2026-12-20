// ../dynamic-signal-filter/dist/processing/block.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}
function finite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function positive(value, name) {
  if (finite(value, name) <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}
function integer(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}
function signalText(value, name) {
  if (typeof value !== "string" || !value.trim() || value.length > 1024) throw new TypeError(`Invalid ${name}`);
}
function validateBlock(block, maxSamples = 1048576) {
  createSource(block.source);
  signalText(block.streamId, "streamId");
  signalText(block.clockId, "clockId");
  integer(block.sequence, 0, Number.MAX_SAFE_INTEGER, "sequence");
  positive(block.sampleRateHz, "sampleRateHz");
  finite(block.startTimeMs, "startTimeMs");
  integer(block.channels.length, 1, 256, "channel count");
  const count = block.channels[0].values.length;
  integer(count, 1, maxSamples, "sample count");
  if (count * block.channels.length > maxSamples) throw new RangeError("Block sample budget exceeded");
  const keys = /* @__PURE__ */ new Set();
  const viewsByBuffer = /* @__PURE__ */ new Map();
  for (const { key, unit, values } of block.channels) {
    signalText(key, "channel key");
    signalText(unit, "channel unit");
    if (keys.has(key)) throw new TypeError("Duplicate channel key");
    keys.add(key);
    if (!(values instanceof Float32Array || values instanceof Float64Array) || !(values.buffer instanceof ArrayBuffer) || values.length !== count) {
      throw new TypeError("Channels require equally sized, non-shared Float32/Float64 arrays");
    }
    const views = viewsByBuffer.get(values.buffer);
    if (Array.isArray(views)) views.push(values);
    else viewsByBuffer.set(values.buffer, views ? [views, values] : values);
  }
  for (const views of viewsByBuffer.values()) {
    if (!Array.isArray(views)) continue;
    views.sort((left, right) => left.byteOffset - right.byteOffset);
    for (let i = 1; i < views.length; i++) {
      const previous = views[i - 1];
      if (previous.byteOffset + previous.byteLength > views[i].byteOffset) {
        throw new TypeError("Overlapping channel views are not supported");
      }
    }
  }
  if (!Number.isFinite(block.startTimeMs + count * 1e3 / block.sampleRateHz)) throw new RangeError("Block duration is not finite");
}

// ../dynamic-signal-filter/dist/processing/validation.js
function integer2(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}

// src/workers/client.ts
var BackpressureError = class extends Error {
  constructor() {
    super("Processing capacity reached; await an outstanding block before submitting more");
    this.name = "BackpressureError";
  }
};
function transferBuffers(block) {
  return [...new Set(block.channels.map((c) => c.values.buffer))];
}
var SignalWorkerClient = class {
  constructor(port, config, options = {}) {
    this.port = port;
    this.config = config;
    this.options = options;
    integer2(options.maxInFlight ?? 2, 1, 32, "maxInFlight");
    integer2(options.timeoutMs ?? 3e4, 1, 3e5, "timeoutMs");
    this.config = structuredClone(config);
    this.options = { ...options };
    this.unlisten = port.listen((message) => {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      clearTimeout(pending.timer);
      if (message.error) {
        const error = new Error(message.error.message);
        error.name = message.error.name;
        pending.reject(error);
      } else pending.resolve(message.result);
    }, (error) => this.close(error));
    this.ready = this.request("init", { config: this.config }).then(() => {
    }, (error) => {
      this.close(error);
      throw error;
    });
    void this.ready.catch(() => {
    });
  }
  port;
  config;
  options;
  ready;
  pending = /* @__PURE__ */ new Map();
  nextId = 0;
  stopped = false;
  unlisten;
  get inFlight() {
    return this.pending.size;
  }
  get closed() {
    return this.stopped;
  }
  request(type, payload, transfer = []) {
    if (this.stopped) return Promise.reject(new Error("Processor is closed"));
    if (this.pending.size >= (this.options.maxInFlight ?? 2)) return Promise.reject(new BackpressureError());
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.close(new Error("Worker processing timed out")), this.options.timeoutMs ?? 3e4);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.port.post({ id, type, ...payload }, transfer);
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timer);
        reject(error);
      }
    });
  }
  /** Await ready first. Default structured clone preserves caller buffers; transfer explicitly detaches them. */
  process(block, { transfer = false } = {}) {
    try {
      validateBlock(block, this.config.maxSamplesPerBlock);
      if (transfer) for (const c of block.channels) {
        if (c.values.byteOffset !== 0 || c.values.byteLength !== c.values.buffer.byteLength) throw new TypeError("Transfer requires whole, exclusively owned channel buffers; use slice() for a view");
      }
      return this.request("process", { block }, transfer ? transferBuffers(block) : []);
    } catch (error) {
      return Promise.reject(error);
    }
  }
  reset() {
    return this.request("reset", {});
  }
  release(source, streamId) {
    return this.request("release", { source, streamId });
  }
  close(error = new Error("Processor closed")) {
    if (this.stopped) return;
    this.stopped = true;
    this.unlisten();
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(error);
    }
    this.pending.clear();
    this.port.terminate();
  }
};

// src/workers/browser.ts
function createBrowserSignalProcessor(config, options = {}) {
  if (options.maxInFlight !== void 0 && (!Number.isInteger(options.maxInFlight) || options.maxInFlight < 1 || options.maxInFlight > 32)) throw new RangeError("maxInFlight must be in 1..32");
  if (options.timeoutMs !== void 0 && (!Number.isInteger(options.timeoutMs) || options.timeoutMs < 1 || options.timeoutMs > 3e5)) throw new RangeError("timeoutMs must be in 1..300000");
  const worker = new Worker(options.workerUrl ?? new URL("./signal-browser.js", import.meta.url), { type: "module", name: "signal-tool" });
  try {
    return new SignalWorkerClient({
      post: (message, transfer) => worker.postMessage(message, transfer),
      listen(message, failed) {
        const onMessage = (event) => message(event.data);
        const onError = (event) => {
          event.preventDefault();
          failed(new Error(event.message || "Signal worker failed"));
        };
        const onMessageError = () => failed(new Error("Signal worker message could not be decoded"));
        worker.addEventListener("message", onMessage);
        worker.addEventListener("error", onError);
        worker.addEventListener("messageerror", onMessageError);
        return () => {
          worker.removeEventListener("message", onMessage);
          worker.removeEventListener("error", onError);
          worker.removeEventListener("messageerror", onMessageError);
        };
      },
      terminate: () => worker.terminate()
    }, config, options);
  } catch (error) {
    worker.terminate();
    throw error;
  }
}
export {
  BackpressureError,
  SignalWorkerClient,
  createBrowserSignalProcessor
};
