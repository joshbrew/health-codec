// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// ../dynamic-signal-filter/dist/processing/block.js
function createSource2(source) {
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
  createSource2(block.source);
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

// ../dynamic-signal-filter/dist/processing/filters.js
function integer3(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}

// src/transports/serial/options.ts
function validateSerialOptions(config) {
  createSource(config.source);
  integer3(config.open.baudRate, 1, 1e8, "baudRate");
  integer3(config.open.bufferSize ?? 65536, 1, 16777216, "bufferSize");
  integer3(config.batchSamples ?? 128, 1, 65536, "batchSamples");
  integer3(config.maxInFlight ?? 2, 1, 16, "maxInFlight");
  integer3(config.maxReadBytes ?? 1048576, 1, 16777216, "maxReadBytes");
  if (typeof config.profile !== "string" || !config.profile.trim()) throw new TypeError("Serial profile required");
  if (config.open.dataBits !== void 0 && ![7, 8].includes(config.open.dataBits)) throw new RangeError("Invalid dataBits");
  if (config.open.stopBits !== void 0 && ![1, 2].includes(config.open.stopBits)) throw new RangeError("Invalid stopBits");
  if (config.open.parity !== void 0 && !["none", "even", "odd"].includes(config.open.parity)) throw new RangeError("Invalid parity");
  if (config.open.flowControl !== void 0 && !["none", "hardware"].includes(config.open.flowControl)) throw new RangeError("Invalid flowControl");
}

// src/local/serial.ts
function supportsWebSerial() {
  return typeof navigator !== "undefined" && Boolean(navigator.serial) && globalThis.isSecureContext === true;
}
async function connectSerial(options) {
  const source = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: options.deviceId, transport: "web-serial" });
  if (typeof options.onBlock !== "function") throw new TypeError("onBlock callback required");
  const setupTimeout = integer2(options.setupTimeoutMs ?? 1e4, 1, 12e4, "setupTimeoutMs");
  const shutdownTimeout = integer2(options.shutdownTimeoutMs ?? 1e3, 1, 1e4, "shutdownTimeoutMs");
  const config = structuredClone({ source, selection: {}, open: options.open, profile: options.profile, settings: options.settings, batchSamples: options.batchSamples, maxInFlight: options.maxInFlight, maxReadBytes: options.maxReadBytes, processing: options.processing });
  validateSerialOptions(config);
  const { signal, onBlock, onError, onDisconnect, workerFactory, workerUrl } = options;
  const abortError = () => new DOMException("Serial connection cancelled", "AbortError");
  if (signal?.aborted) throw abortError();
  const serial = options.serial ?? (typeof navigator !== "undefined" ? navigator.serial : void 0);
  if (!options.port && !serial) throw new Error("Web Serial unavailable; use a supported browser or native/Node serial adapter");
  if (!options.serial && !options.port && globalThis.isSecureContext !== true) throw new Error("Web Serial requires HTTPS/localhost");
  const port = options.port ?? await serial.requestPort(options.filters || options.allowedBluetoothServiceClassIds ? structuredClone({ filters: options.filters, allowedBluetoothServiceClassIds: options.allowedBluetoothServiceClassIds }) : void 0);
  if (signal?.aborted) throw abortError();
  config.selection = { ...port.getInfo() };
  if (port.readable) throw new Error("Selected serial port is already open");
  const worker = workerFactory ? workerFactory(workerUrl ?? new URL("../workers/serial-browser.js", import.meta.url)) : new Worker(workerUrl ?? new URL("../workers/serial-browser.js", import.meta.url), { type: "module", name: "health-codec-serial" });
  return new Promise((resolve, reject) => {
    let ready = false, ended = false, closing = false, closeReason = "requested";
    let closePromise, resolveClose;
    let shutdownTimer;
    const report = (error) => {
      try {
        onError?.(error);
      } catch {
      }
    };
    const cleanup = () => {
      clearTimeout(setupTimer);
      clearTimeout(shutdownTimer);
      signal?.removeEventListener("abort", aborted);
      worker.removeEventListener("message", message);
      worker.removeEventListener("error", failed);
      worker.removeEventListener("messageerror", messageFailed);
      worker.terminate();
    };
    const finish = (reason) => {
      if (ended) return;
      ended = true;
      cleanup();
      if (!ready) reject(new Error(`Serial connection ended before ready (${reason})`));
      resolveClose?.();
      try {
        onDisconnect?.(reason);
      } catch (error) {
        report(error);
      }
    };
    const close = () => {
      if (closePromise) return closePromise;
      if (ended) return Promise.resolve();
      closing = true;
      clearTimeout(setupTimer);
      closePromise = new Promise((done) => {
        resolveClose = done;
      });
      shutdownTimer = setTimeout(() => {
        report(new Error("Serial worker shutdown timed out; worker terminated"));
        finish("timeout");
      }, shutdownTimeout);
      try {
        worker.postMessage({ type: "close" });
      } catch (error) {
        report(error);
        finish("error");
      }
      return closePromise;
    };
    const aborted = () => {
      closeReason = "aborted";
      if (!ready) reject(abortError());
      void close();
    };
    const failed = (event) => {
      event.preventDefault?.();
      const error = new Error(event.message || "Serial worker failed");
      report(error);
      if (!ready) reject(error);
      finish("error");
    };
    const messageFailed = () => {
      report(new Error("Serial worker message could not be decoded"));
      if (!ready) reject(new Error("Serial worker message failed"));
      closeReason = "error";
      void close();
    };
    const message = (event) => {
      if (ended) return;
      const data = event.data;
      if (data.type === "ready" && !ready && !closing) {
        ready = true;
        clearTimeout(setupTimer);
        resolve({ source, get closed() {
          return ended || closing;
        }, close });
      } else if (data.type === "block" && ready && !closing) {
        void Promise.resolve().then(() => {
          validateBlock(data.block, config.processing?.maxSamplesPerBlock);
          for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) if (data.block.source[key] !== source[key]) throw new Error("Serial worker source identity mismatch");
          data.block.source = source;
          return onBlock(data.block);
        }).then(() => {
          if (!ended && !closing) worker.postMessage({ type: "ack", id: data.id });
        }).catch((error) => {
          report(error);
          closeReason = "error";
          void close();
        });
      } else if (data.type === "error") {
        const error = new Error(data.error.message);
        error.name = data.error.name;
        report(error);
        if (!ready) reject(error);
        closeReason = "error";
        void close();
      } else if (data.type === "closed") finish(closing ? closeReason : data.reason);
    };
    const setupTimer = setTimeout(() => {
      const error = new Error("Serial worker setup timed out");
      report(error);
      reject(error);
      closeReason = "timeout";
      void close();
    }, setupTimeout);
    worker.addEventListener("message", message);
    worker.addEventListener("error", failed);
    worker.addEventListener("messageerror", messageFailed);
    signal?.addEventListener("abort", aborted, { once: true });
    if (signal?.aborted) {
      aborted();
      return;
    }
    try {
      worker.postMessage({ type: "start", config });
    } catch (error) {
      report(error);
      reject(error);
      finish("error");
    }
  });
}
export {
  connectSerial,
  supportsWebSerial
};
