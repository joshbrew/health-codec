// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/bridges/protocol.ts
var MAGIC = 826426184;
var MAX_BRIDGE_FRAME_BYTES = 2097152;
var MAX_META_BYTES = 65536;
var HEADER_BYTES = 24;
var SHARED_TIMESTAMPS = 1;
var encoder = new TextEncoder();
var decoder = new TextDecoder("utf-8", { fatal: true });
var align = (n) => n + 7 & ~7;
var formats = { f32: Float32Array, f64: Float64Array, i8: Int8Array, i16: Int16Array, i32: Int32Array, i64: BigInt64Array };
function pairBridgeBatches(raw, reply) {
  const processed = reply.batch;
  if (reply.error || reply.hasProcessed !== void 0 || !processed?.processing || processed.sequence !== raw.sequence || processed.streamId !== raw.streamId || processed.clockId !== raw.clockId || processed.timestamps.length !== raw.timestamps.length || processed.timestamps !== raw.timestamps && raw.timestamps.some((time, index) => !Object.is(time, processed.timestamps[index])) || processed.source.targetUserId !== raw.source.targetUserId || processed.source.connectionId !== raw.source.connectionId || processed.source.deviceId !== raw.source.deviceId || processed.source.transport !== raw.source.transport) {
    throw new Error("Processed bridge reply did not match its input batch");
  }
  return { raw, processed: { ...processed, timestamps: raw.timestamps } };
}
function integer(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new Error("Invalid bridge integer");
  return value;
}
function text(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 1024) throw new Error("Invalid bridge text");
  return value;
}
function format(values) {
  for (const [name, Constructor] of Object.entries(formats)) if (values instanceof Constructor && values.buffer instanceof ArrayBuffer) return name;
  if (Array.isArray(values) && values.every((s) => typeof s === "string")) return "str";
  throw new Error("Unsupported bridge values");
}
function validateBridgeBatch(batch) {
  createSource(batch.source);
  text(batch.streamId);
  text(batch.clockId);
  integer(batch.sequence, 0, Number.MAX_SAFE_INTEGER);
  if (!Number.isFinite(batch.sampleRateHz) || batch.sampleRateHz < 0 || batch.sampleRateHz > 1e7) throw new Error("Invalid bridge sample rate");
  if (!(batch.timestamps instanceof Float64Array) || !(batch.timestamps.buffer instanceof ArrayBuffer) || batch.timestamps.some((t) => !Number.isFinite(t))) throw new Error("Invalid original bridge timestamps");
  const count = integer(batch.timestamps.length, 1, 65536), seen = /* @__PURE__ */ new Set();
  integer(batch.channels.length, 1, 256);
  integer(count * batch.channels.length, 1, 65536);
  for (const c of batch.channels) {
    text(c.key);
    text(c.unit);
    if (c.label !== void 0) text(c.label);
    if (seen.has(c.key)) throw new Error("Duplicate bridge channel");
    seen.add(c.key);
    if (c.values.length !== count) throw new Error("Bridge shape mismatch");
    format(c.values);
  }
  integer(batch.native.bufferedSamples, 0, 16777216);
  integer(batch.native.capacitySamples, 1, 16777216);
  if (typeof batch.native.atCapacity !== "boolean" || batch.native.droppedSamples !== null) throw new Error("Invalid native queue evidence");
}
function encodeBridgeMessage(message, pairedInput) {
  integer(message.id, 0, 2147483647);
  if (pairedInput) pairBridgeBatches(pairedInput, message);
  const payloads = [];
  let meta = { ...message }, payloadSize = 0;
  delete meta.id;
  if (message.batch) {
    const b = message.batch;
    validateBridgeBatch(b);
    if (!pairedInput) payloads.push({ bytes: new Uint8Array(b.timestamps.buffer, b.timestamps.byteOffset, b.timestamps.byteLength), format: "f64" });
    const channels = b.channels.map((c) => {
      const fmt = format(c.values);
      let bytes2;
      if (fmt === "str") {
        const strings = [];
        let size2 = 0;
        for (const value of c.values) {
          if (value.length > MAX_BRIDGE_FRAME_BYTES) throw new Error("Bridge string budget exceeded");
          const encoded = encoder.encode(value);
          size2 += 4 + encoded.length;
          if (size2 > MAX_BRIDGE_FRAME_BYTES) throw new Error("Bridge string budget exceeded");
          strings.push(encoded);
        }
        bytes2 = new Uint8Array(size2);
        const view2 = new DataView(bytes2.buffer);
        let offset2 = 0;
        for (const s of strings) {
          view2.setUint32(offset2, s.length, true);
          bytes2.set(s, offset2 + 4);
          offset2 += 4 + s.length;
        }
      } else {
        const values = c.values;
        bytes2 = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
      }
      payloads.push({ bytes: bytes2, format: fmt });
      return { key: c.key, unit: c.unit, ...c.label ? { label: c.label } : {}, format: fmt, bytes: bytes2.length };
    });
    meta.batch = { source: b.source, streamId: b.streamId, sequence: b.sequence, sampleRateHz: b.sampleRateHz, clockId: b.clockId, native: b.native, count: b.timestamps.length, channels, ...b.processing ? { processing: b.processing } : {} };
  }
  const json = encoder.encode(JSON.stringify(meta));
  if (json.length > MAX_META_BYTES) throw new Error("Bridge header budget exceeded");
  payloadSize = payloads.reduce((n, p) => n + align(p.bytes.length), 0);
  const size = HEADER_BYTES + align(json.length) + payloadSize;
  if (size > MAX_BRIDGE_FRAME_BYTES) throw new Error("Bridge frame budget exceeded");
  const output = new ArrayBuffer(size), view = new DataView(output);
  view.setUint32(0, MAGIC, true);
  view.setUint32(4, size, true);
  view.setUint32(8, json.length, true);
  view.setUint32(12, 1, true);
  view.setUint32(16, message.id, true);
  if (pairedInput) view.setUint32(20, SHARED_TIMESTAMPS, true);
  const bytes = new Uint8Array(output);
  bytes.set(json, HEADER_BYTES);
  let offset = HEADER_BYTES + align(json.length);
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) throw new Error("Bridge encoding requires a little-endian host");
  for (const p of payloads) {
    bytes.set(p.bytes, offset);
    offset += align(p.bytes.length);
  }
  return output;
}
function decodeBridgeMessage(input, pairedInput) {
  if (!(input instanceof ArrayBuffer) || input.byteLength < HEADER_BYTES || input.byteLength > MAX_BRIDGE_FRAME_BYTES) throw new Error("Invalid bridge frame size");
  const view = new DataView(input);
  if (view.getUint32(0, true) !== MAGIC || view.getUint32(4, true) !== input.byteLength || view.getUint32(12, true) !== 1) throw new Error("Invalid bridge frame/version");
  const headerSize = integer(view.getUint32(8, true), 2, MAX_META_BYTES);
  let offset = HEADER_BYTES + align(headerSize);
  if (offset > input.byteLength) throw new Error("Truncated bridge header");
  const message = JSON.parse(decoder.decode(new Uint8Array(input, HEADER_BYTES, headerSize)));
  const flags = view.getUint32(20, true);
  if (!message || typeof message !== "object" || Array.isArray(message) || Object.hasOwn(message, "id") || flags !== 0 && flags !== SHARED_TIMESTAMPS) throw new Error("Invalid bridge header");
  const sharesTime = flags === SHARED_TIMESTAMPS;
  if (sharesTime && (!pairedInput || !message.batch || message.error || message.hasProcessed !== void 0)) {
    throw new Error("Shared bridge timestamps require a pending paired input");
  }
  message.id = view.getUint32(16, true);
  integer(message.id, 0, 2147483647);
  if (message.batch) {
    const b = message.batch, count = integer(b.count, 1, 65536);
    const timeBytes = sharesTime ? 0 : count * 8;
    if (!Array.isArray(b.channels) || b.channels.length < 1 || b.channels.length > 256 || count * b.channels.length > 65536 || offset + timeBytes > input.byteLength || sharesTime && pairedInput.timestamps.length !== count) throw new Error("Invalid bridge sample budget");
    const timestamps = sharesTime ? pairedInput.timestamps : new Float64Array(input, offset, count);
    offset += timeBytes;
    const channels = b.channels.map((c) => {
      const size = integer(c.bytes, 0, MAX_BRIDGE_FRAME_BYTES);
      if (offset + size > input.byteLength) throw new Error("Truncated bridge values");
      let values;
      if (c.format === "str") {
        let position = offset;
        const strings = [];
        for (let i = 0; i < count; i++) {
          if (position + 4 > offset + size) throw new Error("Truncated bridge string");
          const length = view.getUint32(position, true);
          position += 4;
          if (position + length > offset + size) throw new Error("Invalid bridge string size");
          strings.push(decoder.decode(new Uint8Array(input, position, length)));
          position += length;
        }
        if (position !== offset + size) throw new Error("Trailing bridge string bytes");
        values = strings;
      } else {
        if (!Object.hasOwn(formats, c.format)) throw new Error("Unknown bridge channel format");
        const Constructor = formats[c.format];
        if (size !== count * Constructor.BYTES_PER_ELEMENT) throw new Error("Invalid bridge numeric shape");
        values = new Constructor(input, offset, count);
      }
      offset += align(size);
      return { key: c.key, unit: c.unit, ...c.label ? { label: c.label } : {}, values };
    });
    message.batch = { source: createSource(b.source), streamId: b.streamId, sequence: b.sequence, sampleRateHz: b.sampleRateHz, clockId: b.clockId, native: b.native, timestamps, channels, ...b.processing ? { processing: b.processing } : {} };
    validateBridgeBatch(message.batch);
  }
  if (offset !== input.byteLength) throw new Error("Trailing bridge payload");
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) throw new Error("Bridge decoding requires a little-endian host");
  if (sharesTime) pairBridgeBatches(pairedInput, message);
  return message;
}

// src/bridges/gateway-client.ts
var GatewayConnection = class {
  ready;
  socket;
  pending;
  nextId = 0;
  stopped = false;
  timeoutMs;
  constructor(options, action, streamId) {
    const url = new URL(options.url);
    if (!["ws:", "wss:"].includes(url.protocol) || url.hostname !== "127.0.0.1" || url.pathname !== "/health-codec" || !url.port || url.search || url.hash || url.username || url.password) throw new Error("Use the explicit loopback health-codec gateway URL");
    if (typeof options.token !== "string" || options.token.length < 32 || options.token.length > 256) throw new Error("Invalid gateway token");
    this.timeoutMs = options.timeoutMs ?? 1e4;
    if (!Number.isSafeInteger(this.timeoutMs) || this.timeoutMs < 100 || this.timeoutMs > 12e4) throw new Error("Invalid gateway timeout");
    this.socket = new WebSocket(url);
    this.socket.binaryType = "arraybuffer";
    this.socket.addEventListener("message", (event) => {
      try {
        if (!(event.data instanceof ArrayBuffer) || event.data.byteLength > MAX_BRIDGE_FRAME_BYTES) throw new Error("Gateway binary frame required");
        const p = this.pending;
        const message = decodeBridgeMessage(event.data, p?.input);
        if (!p || p.id !== message.id) throw new Error("Unrequested gateway response");
        let result = message.batch ?? message.result;
        if (!message.error && p.op === "readWithRaw") {
          if (p.input) result = pairBridgeBatches(p.input, message);
          else if (message.hasProcessed === true) {
            if (!message.batch) throw new Error("Paired gateway reply omitted its input batch");
            p.input = message.batch;
            return;
          } else {
            if (!message.batch && message.result !== null) throw new Error("Invalid paired gateway reply");
            result = message.batch ? { raw: message.batch } : null;
          }
        }
        this.pending = void 0;
        clearTimeout(p.timer);
        if (message.error) {
          const { message: text2, code } = message.error;
          p.reject(Object.assign(new Error(text2), {
            ...typeof code === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(code) ? { code } : {}
          }));
        } else p.resolve(result);
      } catch (error) {
        this.close(error);
      }
    });
    this.socket.addEventListener("error", () => this.close(new Error("Gateway connection failed")));
    this.socket.addEventListener("close", () => this.close(new Error("Gateway disconnected")));
    this.ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Gateway connection deadline exceeded"));
        this.close();
      }, this.timeoutMs);
      this.socket.addEventListener("open", () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
      this.socket.addEventListener("close", () => {
        clearTimeout(timer);
        reject(new Error("Gateway closed before connection"));
      }, { once: true });
    }).then(() => this.request("auth", { token: options.token, action, streamId }));
    void this.ready.catch(() => {
    });
  }
  get closed() {
    return this.stopped;
  }
  request(op, payload = {}) {
    if (this.stopped || this.socket.readyState !== WebSocket.OPEN) return Promise.reject(new Error("Gateway connection closed"));
    if (this.pending) return Promise.reject(new Error("Gateway request already pending"));
    const id = ++this.nextId;
    let frame;
    try {
      frame = encodeBridgeMessage({ id, op, ...payload });
    } catch (error) {
      return Promise.reject(error);
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.close(new Error("Gateway response deadline exceeded")), this.timeoutMs);
      this.pending = { id, op, resolve, reject, timer };
      try {
        this.socket.send(frame);
      } catch (error) {
        this.close(error);
      }
    });
  }
  async read(preset) {
    await this.ready;
    return this.request("read", preset === void 0 ? {} : { preset });
  }
  /** Request host-side paired batches. The stream must allow readWithRaw. */
  async readWithRaw(preset) {
    await this.ready;
    return this.request("readWithRaw", { preset, compactTimestamps: true });
  }
  close(error = new Error("Gateway closed")) {
    if (this.stopped) return;
    this.stopped = true;
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending.reject(error);
      this.pending = void 0;
    }
    this.socket.close();
  }
};

// src/bridges/timing.ts
var minSafeBigInt = BigInt(Number.MIN_SAFE_INTEGER);
var maxSafeBigInt = BigInt(Number.MAX_SAFE_INTEGER);
function bridgeBatchToSignalBlock(batch, options, ownership = {}) {
  validateBridgeBatch(batch);
  const { sampleRateHz, toleranceMs, originSeconds } = options;
  if (!Number.isFinite(originSeconds) || !Number.isFinite(sampleRateHz) || sampleRateHz <= 0 || !Number.isFinite(toleranceMs) || toleranceMs < 0 || toleranceMs > 500 / sampleRateHz || !options.channels.length || new Set(options.channels).size !== options.channels.length) throw new Error("Invalid explicit bridge timing policy");
  const startTimeMs = (batch.timestamps[0] - originSeconds) * 1e3;
  if (!Number.isFinite(startTimeMs)) throw new Error("Invalid bridge clock origin range");
  for (let i = 0; i < batch.timestamps.length; i++) if (i && batch.timestamps[i] <= batch.timestamps[i - 1] || Math.abs((batch.timestamps[i] - batch.timestamps[0]) * 1e3 - i * 1e3 / sampleRateHz) > toleranceMs) throw new Error("Irregular bridge times require explicit resampling");
  const channels = options.channels.map((key) => {
    const c = batch.channels.find((c2) => c2.key === key);
    if (!c || !ArrayBuffer.isView(c.values)) throw new Error("Select numeric waveform channels for DSP");
    const input = c.values;
    const values = new Float64Array(input.length);
    if (input instanceof BigInt64Array) {
      for (let i = 0; i < input.length; i++) {
        const value = input[i];
        if (value > maxSafeBigInt || value < minSafeBigInt) throw new Error("Unsafe bridge numeric conversion");
        values[i] = Number(value);
      }
    } else {
      values.set(input);
    }
    return { key: c.key, unit: c.unit, ...c.label === void 0 ? {} : { label: c.label }, values };
  });
  const timestamps = ownership.shareTimestamps ? batch.timestamps : batch.timestamps.slice();
  return { source: batch.source, streamId: batch.streamId, sequence: batch.sequence, sampleRateHz, startTimeMs, clockId: `${batch.clockId}:origin:${originSeconds}`, channels, bridge: { timestamps, originSeconds, native: { ...batch.native } } };
}

// src/bridges/gateway-worker.ts
var connection;
var stopped = false;
var busy = false;
var filtering;
var hostPairs = false;
function transferBatch(transfer, batch) {
  transfer.add(batch.timestamps.buffer);
  for (const { values } of batch.channels) {
    if (ArrayBuffer.isView(values)) transfer.add(values.buffer);
  }
}
var port = self;
port.onmessage = async (event) => {
  const { id, op, ...payload } = event.data;
  if (op === "close") {
    stopped = true;
    connection?.close();
    port.postMessage({ id, result: { closed: true } });
    return;
  }
  if (stopped || busy) {
    port.postMessage({ id, error: { message: stopped ? "Gateway worker closed" : "Gateway worker busy" } });
    return;
  }
  busy = true;
  try {
    let result;
    const transfer = /* @__PURE__ */ new Set();
    if (op === "init") {
      if (connection) throw new Error("Gateway worker already initialized");
      const processing = payload.processing;
      if (processing) {
        const { SignalProcessor } = await import("../processing/index.js");
        if (stopped) return;
        filtering = { processor: new SignalProcessor(processing.filters), timing: processing.timing };
      }
      connection = new GatewayConnection(payload.options, "open", payload.streamId);
      result = await connection.ready;
      hostPairs = result.operations?.includes("readWithRaw") === true;
    } else {
      if (!connection) throw new Error("Gateway worker not initialized");
      const includeRaw = op === "readWithRaw";
      const fetchPair = includeRaw && hostPairs;
      result = fetchPair ? await connection.readWithRaw(payload.preset) : await connection.request(includeRaw ? "read" : op, payload);
      if ((op === "read" || includeRaw) && result) {
        const pair = fetchPair ? result : { raw: result };
        const { raw } = pair;
        let { processed } = pair;
        if (filtering) {
          if (processed) throw new Error("Select either host or browser DSP for paired gateway reads");
          const policy = filtering.timing[raw.streamId] ?? filtering.timing["*"];
          if (!policy) throw new Error("Missing browser DSP timing policy");
          const dense = bridgeBatchToSignalBlock(raw, policy, { shareTimestamps: includeRaw });
          const output = filtering.processor.process(dense, { inPlace: true });
          processed = {
            ...raw,
            timestamps: dense.bridge.timestamps,
            sampleRateHz: output.sampleRateHz,
            channels: output.channels,
            processing: output.processing
          };
        }
        if (processed) transferBatch(transfer, processed);
        if (includeRaw || !processed) transferBatch(transfer, raw);
        result = includeRaw ? { raw, ...processed ? { processed } : {} } : processed ?? raw;
      }
    }
    if (stopped) return;
    port.postMessage({ id, result }, [...transfer]);
  } catch (error) {
    const cause = error instanceof Error ? error : new Error("Gateway worker failed");
    connection?.close();
    stopped = true;
    port.postMessage({ id, error: { message: cause.message, ..."code" in cause ? { code: cause.code } : {} } });
  } finally {
    busy = false;
  }
};
