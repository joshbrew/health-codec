// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// ../dynamic-signal-filter/dist/processing/filters.js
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

// ../dynamic-signal-filter/dist/processing/block.js
function createSource2(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}
function finite2(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function positive2(value, name) {
  if (finite2(value, name) <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}
function integer2(value, low, high, name) {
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
  integer2(block.sequence, 0, Number.MAX_SAFE_INTEGER, "sequence");
  positive2(block.sampleRateHz, "sampleRateHz");
  finite2(block.startTimeMs, "startTimeMs");
  integer2(block.channels.length, 1, 256, "channel count");
  const count = block.channels[0].values.length;
  integer2(count, 1, maxSamples, "sample count");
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

// src/integrations/banglejs/bluetooth/protocol.ts
var bangleUuids = Object.freeze({ service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e", receive: "6e400003-b5a3-f393-e0a9-e50e24dcca9e", transmit: "6e400002-b5a3-f393-e0a9-e50e24dcca9e" });
var definitions = {
  ppg: { id: 1, event: "HRM-raw", fields: ["raw", "filt", "bpm", "confidence"], units: ["count", "count", "bpm", "%"] },
  accelerometer: { id: 2, event: "accel", fields: ["x", "y", "z"], units: ["g", "g", "g"] },
  magnetometer: { id: 3, event: "mag", fields: ["x", "y", "z", "dx", "dy", "dz", "heading"], units: ["device-unit", "device-unit", "device-unit", "device-unit", "device-unit", "device-unit", "deg"] },
  pressure: { id: 4, event: "pressure", fields: ["temperature", "pressure", "altitude"], units: ["degC", "hPa", "m"] },
  heartRate: { id: 5, event: "HRM", fields: ["bpm", "confidence"], units: ["bpm", "%"] }
};
for (const value of Object.values(definitions)) {
  Object.freeze(value.fields);
  Object.freeze(value.units);
  Object.freeze(value);
}
var bangleStreams = Object.freeze(definitions);
function bangleStreamMask(streams) {
  integer(streams.length, 1, 5, "Bangle stream count");
  let mask = 0;
  for (const stream of streams) {
    if (!Object.hasOwn(bangleStreams, stream)) throw new TypeError("Unknown Bangle stream");
    const bit = 2 ** (bangleStreams[stream].id - 1);
    if (mask & bit) throw new TypeError("Duplicate Bangle stream");
    mask |= bit;
  }
  return mask;
}
function bangleStreamsFromMask(mask) {
  integer(mask, 0, 31, "Bangle stream mask");
  return Object.freeze(Object.keys(bangleStreams).filter((key) => mask & 2 ** (bangleStreams[key].id - 1)));
}
var crcTable = Uint16Array.from({ length: 256 }, (_, index) => {
  let value = index << 8;
  for (let bit = 0; bit < 8; bit++) value = value & 32768 ? (value << 1 ^ 4129) & 65535 : value << 1 & 65535;
  return value;
});
function bangleCrc16(bytes) {
  let crc = 65535;
  for (const byte of bytes) crc = (crc << 8 ^ crcTable[crc >>> 8 ^ byte]) & 65535;
  return crc;
}
function decodeBangleFrame(bytes) {
  integer(bytes.length, 18, 256, "Bangle frame bytes");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint8(0) !== 72 || view.getUint8(1) !== 67 || view.getUint8(2) !== 1 || view.getUint16(4, true) !== bytes.length) throw new RangeError("Invalid Bangle frame header/version/length");
  const type = view.getUint8(3);
  if (![1, 2, 3].includes(type)) throw new TypeError("Unknown Bangle frame type");
  if (view.getUint16(bytes.length - 2, true) !== bangleCrc16(bytes.subarray(0, -2))) throw new RangeError("Bangle frame CRC mismatch");
  const streamId = view.getUint8(14), count = view.getUint8(15);
  if (type !== 2 && (streamId || count)) throw new RangeError("Control/fault frame has sample fields");
  return { type, session: view.getUint32(6, true), id: view.getUint32(10, true), streamId, count, payload: bytes.slice(16, -2) };
}
var BangleFrameDecoder = class {
  constructor(maxDiscardedBytes = 1024) {
    this.maxDiscardedBytes = maxDiscardedBytes;
    integer(maxDiscardedBytes, 0, 65536, "maxDiscardedBytes");
  }
  maxDiscardedBytes;
  buffer = new Uint8Array(256);
  used = 0;
  discarded = 0;
  reset() {
    this.used = this.discarded = 0;
  }
  push(bytes, emit) {
    integer(bytes.length, 0, 65536, "notification bytes");
    for (const byte of bytes) {
      if (!this.used && byte !== 72) {
        if (++this.discarded > this.maxDiscardedBytes) throw new Error("Bangle companion handshake not found; run the watch app first");
        continue;
      }
      if (this.used === 1 && byte !== 67) {
        this.used = byte === 72 ? 1 : 0;
        if (++this.discarded > this.maxDiscardedBytes) throw new Error("Bangle framing garbage budget exceeded");
        continue;
      }
      this.buffer[this.used++] = byte;
      if (this.used >= 6) {
        const length = this.buffer[4] | this.buffer[5] << 8;
        if (length < 18 || length > 256 || this.buffer[2] !== 1) throw new RangeError("Unsupported Bangle frame header");
        if (this.used === length) {
          const frame = decodeBangleFrame(this.buffer.subarray(0, length));
          this.used = 0;
          this.discarded = 0;
          emit(frame);
        }
      }
    }
  }
};
function encodeBangleCommand(command) {
  if (!["hello", "start", "stop", "ping", "ack"].includes(command.op)) throw new TypeError("Unknown Bangle command");
  integer(command.session, 1, 4294967295, "session");
  integer(command.id, 1, 4294967295, "command id");
  const value = { op: command.op, s: command.session, id: command.id, ...command.mask === void 0 ? {} : { mask: integer(command.mask, 1, 31, "stream mask") } };
  const text = `//HC1 ${JSON.stringify(value)}
`;
  if (text.length > 128) throw new RangeError("Bangle command too long");
  return Uint8Array.from(text, (ch) => ch.charCodeAt(0));
}
function decodeBangleControl(frame) {
  if (frame.type === 2 || frame.payload.length > 238 || frame.payload.some((v) => v < 32 || v > 126)) throw new TypeError("Invalid Bangle control payload");
  const result = JSON.parse(String.fromCharCode(...frame.payload));
  if (!result || typeof result !== "object" || Array.isArray(result) || !Number.isSafeInteger(result.code) || result.code < 0) throw new TypeError("Invalid Bangle response status");
  return result;
}
function decodeBangleBatch(frame, source, clockId, receivedTimeMs) {
  if (frame.type !== 2) throw new TypeError("Expected a Bangle sample frame");
  const entry = Object.entries(bangleStreams).find(([, d]) => d.id === frame.streamId);
  if (!entry) throw new TypeError("Unknown Bangle sample stream");
  const [stream, definition] = entry, stride = 8 * (definition.fields.length + 1);
  integer(frame.count, 1, 32, "sample count");
  if (frame.payload.length !== 4 + stride * frame.count) throw new RangeError("Bangle sample count/length mismatch");
  const view = new DataView(frame.payload.buffer, frame.payload.byteOffset, frame.payload.byteLength), sampleSequence = view.getUint32(0, true);
  if (sampleSequence + frame.count > 4294967296) throw new RangeError("Bangle sample sequence overflow");
  const timestampsMs = new Float64Array(frame.count), output = definition.fields.map(() => new Float64Array(frame.count));
  let at = 4, invalidValues = 0;
  for (let n = 0; n < frame.count; n++) {
    const timestamp = finite(view.getFloat64(at, true), "watch timestamp");
    at += 8;
    if (timestamp < 0 || n && timestamp <= timestampsMs[n - 1]) throw new RangeError("Bangle timestamps must increase");
    timestampsMs[n] = timestamp;
    for (let ch = 0; ch < output.length; ch++, at += 8) {
      const value = view.getFloat64(at, true);
      if (Number.isNaN(value)) invalidValues++;
      else finite(value, "Bangle sample");
      output[ch][n] = value;
    }
  }
  return { source: createSource(source), stream, sequence: frame.id, sampleSequence, timestampsMs, clockId, receivedTimeMs: finite(receivedTimeMs, "receipt time"), invalidValues, channels: definition.fields.map((key, i) => ({ key, unit: definition.units[i], values: output[i] })) };
}
function bangleBatchToSignalBlock(batch, options) {
  positive(options.sampleRateHz, "sampleRateHz");
  if (finite(options.toleranceMs, "toleranceMs") < 0) throw new RangeError("Negative timing tolerance");
  if (options.toleranceMs > 500 / options.sampleRateHz) throw new RangeError("Timing tolerance must not exceed half a sample interval");
  integer(batch.timestampsMs.length, 2, 32, "timing sample count");
  integer(options.channels.length, 1, 7, "selected channels");
  if (new Set(options.channels).size !== options.channels.length || options.channels.some((key) => ["bpm", "confidence", "heading", "temperature", "pressure", "altitude"].includes(key))) throw new TypeError("Select distinct waveform channels; estimates/environment remain event data");
  const channels = options.channels.map((key) => {
    const channel = batch.channels.find((c) => c.key === key);
    if (!channel) throw new TypeError("Channel not in batch");
    return { ...channel, values: channel.values.slice() };
  });
  for (let i = 0; i < batch.timestampsMs.length; i++) if (Math.abs(batch.timestampsMs[i] - batch.timestampsMs[0] - i * 1e3 / options.sampleRateHz) > options.toleranceMs) throw new RangeError("Bangle event timing does not match the chosen uniform rate");
  const block = {
    source: batch.source,
    streamId: `bangle:${batch.stream}`,
    sequence: integer(options.sequence, 0, Number.MAX_SAFE_INTEGER, "signal sequence"),
    sampleRateHz: options.sampleRateHz,
    startTimeMs: batch.timestampsMs[0],
    clockId: batch.clockId,
    channels,
    bangle: { sampleSequence: batch.sampleSequence, watchBatchSequence: batch.sequence, timestampsMs: batch.timestampsMs.slice(), receivedTimeMs: batch.receivedTimeMs, timing: "caller-rate-within-tolerance", toleranceMs: options.toleranceMs }
  };
  validateBlock(block);
  return block;
}

// src/integrations/banglejs/bluetooth/bluetooth.ts
async function openBangleBluetooth(options) {
  const { signal } = options, abortError = () => new DOMException("Bangle connection cancelled", "AbortError");
  if (signal?.aborted) throw abortError();
  const bluetooth = options.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!options.device && (!bluetooth || !options.bluetooth && globalThis.isSecureContext !== true)) throw new Error("Bangle needs Web Bluetooth in a secure context, or an explicit byte transport");
  let device, receive, transmit;
  let closed = false, owned = false, listener, disconnected;
  const waits = /* @__PURE__ */ new Set();
  function close(error) {
    if (closed) return;
    closed = true;
    signal?.removeEventListener("abort", aborted);
    receive?.removeEventListener("characteristicvaluechanged", value);
    device?.removeEventListener("gattserverdisconnected", dropped);
    for (const reject of [...waits]) reject(error ?? abortError());
    waits.clear();
    let reason = error;
    try {
      if (owned && device?.gatt?.connected) device.gatt.disconnect();
    } catch (failure) {
      reason = failure;
    }
    try {
      disconnected?.(reason);
    } finally {
      listener = disconnected = void 0;
    }
  }
  function aborted() {
    close(abortError());
  }
  function dropped() {
    close(new Error("Bangle GATT disconnected"));
  }
  function value() {
    if (!closed && receive?.value && listener) listener(new Uint8Array(receive.value.buffer, receive.value.byteOffset, receive.value.byteLength));
  }
  function check() {
    if (closed || signal?.aborted) throw abortError();
  }
  function wait(promise, chooser = false) {
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, result) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        waits.delete(fail);
        if (error) reject(error);
        else resolve(result);
      };
      const fail = (error) => finish(error), timer = chooser ? void 0 : setTimeout(() => {
        const error = new Error("Bangle GATT operation timed out");
        finish(error);
        close(error);
      }, options.timeoutMs);
      waits.add(fail);
      promise.then((result) => finish(void 0, result), fail);
      if (closed) fail(abortError());
    });
  }
  signal?.addEventListener("abort", aborted, { once: true });
  try {
    device = options.device ?? await wait(bluetooth.requestDevice({ filters: [{ namePrefix: "Bangle.js" }], optionalServices: [bangleUuids.service] }), true);
    check();
    if (!device.id || !device.gatt) throw new Error("Bangle has no accessible GATT server");
    if (device.gatt.connected) throw new Error("Bangle GATT already connected; close its existing session first");
    owned = true;
    device.addEventListener("gattserverdisconnected", dropped);
    const connection = device.gatt.connect();
    void connection.then(() => {
      if (closed && device?.gatt?.connected) device.gatt.disconnect();
    }, () => {
    });
    const server = await wait(connection);
    check();
    const service = await wait(server.getPrimaryService(bangleUuids.service));
    check();
    receive = await wait(service.getCharacteristic(bangleUuids.receive));
    check();
    transmit = await wait(service.getCharacteristic(bangleUuids.transmit));
    check();
    if (!transmit.writeValueWithResponse && !(transmit.properties?.writeWithoutResponse && transmit.writeValueWithoutResponse)) throw new Error("Bangle UART receive characteristic is not writable");
    receive.addEventListener("characteristicvaluechanged", value);
    await wait(receive.startNotifications());
    check();
    return {
      deviceId: device.id,
      deviceName: device.name,
      kind: device.transport ?? "web-bluetooth",
      listen(data, failed) {
        check();
        if (listener) throw new Error("Bangle transport already has an owner");
        listener = data;
        disconnected = failed;
        return () => {
          listener = disconnected = void 0;
        };
      },
      async write(bytes) {
        check();
        for (let at = 0; at < bytes.length; at += 20) {
          check();
          const chunk = bytes.slice(at, at + 20);
          await wait(transmit.properties?.writeWithoutResponse && transmit.writeValueWithoutResponse ? transmit.writeValueWithoutResponse(chunk) : transmit.writeValueWithResponse(chunk));
        }
      },
      close() {
        close();
      }
    };
  } catch (error) {
    close(error);
    throw error;
  }
}

// src/integrations/banglejs/bluetooth/client.ts
var BangleBusyError = class extends Error {
  constructor() {
    super("Bangle control operation pending; await it before another command");
    this.name = "BangleBusyError";
  }
};
var BangleCommandError = class extends Error {
  constructor(opcode, code, detail) {
    super(`Bangle ${opcode}: ${detail} (${code})`);
    this.opcode = opcode;
    this.code = code;
    this.name = "BangleCommandError";
  }
  opcode;
  code;
};
async function connectBangle(options) {
  const route = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: "pending", transport: "pending" });
  const { signal, onBatch, onError, onDisconnect } = options, clock = options.clock ?? Date.now;
  if (typeof onBatch !== "function") throw new TypeError("onBatch is required");
  const timeout = integer(options.timeoutMs ?? 3e3, 1, 6e4, "timeoutMs"), cancelled = () => new DOMException("Bangle connection closed", "AbortError");
  if (signal?.aborted) throw cancelled();
  const transport = options.transport ?? await openBangleBluetooth({ ...options, timeoutMs: timeout });
  let source;
  try {
    source = createSource({ ...route, deviceId: transport.deviceId, transport: transport.kind });
  } catch (error) {
    await transport.close();
    throw error;
  }
  const random = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(random);
  else random[0] = Math.floor(Math.random() * 4294967295);
  const session = random[0] || 1, parser = new BangleFrameDecoder();
  let closed = false, unlisten, closing;
  let nextId = 0, activeMask = 0, startingMask = 0, startId = 0, lastBatch = 0, writes = 0, delivering = false, creditAvailable = false;
  let heartbeat, capabilities;
  let writeTail = Promise.resolve(), held;
  const expected = /* @__PURE__ */ new Map();
  let pending;
  const report = (error) => {
    try {
      onError?.(error);
    } catch {
    }
  };
  function end(reason, error = cancelled()) {
    if (closed) return;
    closed = true;
    if (heartbeat !== void 0) clearInterval(heartbeat);
    heartbeat = void 0;
    signal?.removeEventListener("abort", aborted);
    unlisten?.();
    pending?.reject(error);
    pending = void 0;
    activeMask = startingMask = 0;
    held = void 0;
    expected.clear();
    parser.reset();
    closing = Promise.resolve().then(() => transport.close()).catch(report);
    try {
      onDisconnect?.(reason);
    } catch (observerError) {
      report(observerError);
    }
  }
  function fatal(error) {
    if (!closed) {
      report(error);
      end("error", error);
    }
  }
  function aborted() {
    end("aborted");
  }
  function assertOpen() {
    if (closed || signal?.aborted) throw cancelled();
  }
  function send(bytes, beforeWrite) {
    assertOpen();
    if (writes >= 2) return Promise.reject(new BangleBusyError());
    writes++;
    const operation = writeTail.then(() => {
      assertOpen();
      beforeWrite?.();
      return transport.write(bytes);
    });
    const result = operation.finally(() => {
      writes--;
    });
    writeTail = result.catch(() => {
    });
    return result;
  }
  async function request(op, mask) {
    assertOpen();
    if (pending) throw new BangleBusyError();
    const id = integer(++nextId, 1, 4294967295, "request id");
    if (op === "start") startId = id;
    let transaction;
    const reply = new Promise((resolve, reject) => {
      pending = transaction = { op, id, responded: false, resolve, reject };
    });
    const timer = setTimeout(() => fatal(new Error("Bangle command timed out; run the health-codec watch app and reconnect")), timeout);
    try {
      const [, result] = await Promise.all([send(encodeBangleCommand({ op, session, id, mask })), reply]);
      assertOpen();
      if (result.code) throw new BangleCommandError(op, result.code, typeof result.error === "string" ? result.error : "device rejected command");
      return result;
    } catch (error) {
      if (!(error instanceof BangleCommandError) && !closed) fatal(error);
      throw error;
    } finally {
      clearTimeout(timer);
      if (pending === transaction) pending = void 0;
    }
  }
  function deliver() {
    if (closed || delivering || !held || !activeMask) return;
    const batch = held;
    delivering = true;
    void Promise.resolve().then(() => {
      if (!closed) return onBatch(batch);
    }).then(async () => {
      if (held === batch) held = void 0;
      if (!closed && activeMask) await send(encodeBangleCommand({ op: "ack", session, id: batch.sequence }), () => {
        creditAvailable = true;
      });
    }).catch(fatal).finally(() => {
      delivering = false;
      deliver();
    });
  }
  function receive(frame) {
    if (closed) return;
    try {
      if (frame.session !== session) throw new Error("Bangle session mismatch");
      if (frame.type === 3) {
        const fault = decodeBangleControl(frame);
        throw new Error(`Bangle companion stopped: ${String(fault.error ?? "unknown fault")}; unsent samples: ${String(fault.discardedSamples ?? "unknown")}`);
      }
      if (frame.type === 1) {
        const response = decodeBangleControl(frame);
        if (!pending || pending.responded || frame.id !== pending.id || response.op !== pending.op) throw new Error("Unexpected Bangle command response");
        pending.responded = true;
        pending.resolve(response);
        return;
      }
      if (held || !creditAvailable) throw new Error("Bangle sent another data frame without consumer credit");
      const batch = decodeBangleBatch(frame, source, `bangle-system:${source.connectionId}:${session}:${startId}`, clock());
      const allowed = activeMask || startingMask;
      if (!bangleStreamsFromMask(allowed).includes(batch.stream) || frame.id !== lastBatch + 1) throw new Error("Bangle stream/batch sequence gap");
      const previous = expected.get(batch.stream);
      if (batch.sampleSequence !== (previous?.samples ?? 0) || previous && batch.timestampsMs[0] <= previous.lastTime) throw new Error("Bangle sample/clock sequence gap");
      expected.set(batch.stream, { samples: batch.sampleSequence + batch.timestampsMs.length, lastTime: batch.timestampsMs[batch.timestampsMs.length - 1] });
      lastBatch = frame.id;
      creditAvailable = false;
      held = batch;
      deliver();
    } catch (error) {
      fatal(error);
    }
  }
  signal?.addEventListener("abort", aborted, { once: true });
  try {
    unlisten = transport.listen((bytes) => {
      try {
        parser.push(bytes, receive);
      } catch (error) {
        fatal(error);
      }
    }, (error) => {
      if (!closed) end(signal?.aborted ? "aborted" : "device", error ?? cancelled());
    });
    if (closed) unlisten();
    assertOpen();
    const hello = await request("hello");
    if (!["BANGLEJS", "BANGLEJS2"].includes(String(hello.board)) || typeof hello.firmware !== "string" || hello.firmware.length > 24 || hello.clock !== "system-relative-callback-ms" || hello.leaseMs !== 5e3) throw new Error("Unsupported Bangle companion capability response");
    capabilities = Object.freeze({ board: String(hello.board), firmware: hello.firmware, streams: bangleStreamsFromMask(hello.mask), clock: "system-relative-callback-ms", leaseMs: 5e3 });
    return Object.freeze({
      source,
      capabilities,
      deviceName: transport.deviceName,
      get closed() {
        return closed;
      },
      get activeStreams() {
        return bangleStreamsFromMask(activeMask);
      },
      get pendingBatches() {
        return held ? 1 : 0;
      },
      async start(streams) {
        assertOpen();
        if (activeMask || startingMask) throw new Error("Stop the current Bangle streams before changing selection");
        if (pending) throw new BangleBusyError();
        const mask = bangleStreamMask([...streams]);
        if (streams.some((s) => !capabilities.streams.includes(s))) throw new Error("Bangle stream not supported by this companion/board");
        if (held || delivering) throw new BangleBusyError();
        startingMask = mask;
        lastBatch = 0;
        expected.clear();
        creditAvailable = true;
        try {
          const result = await request("start", mask);
          if (result.mask !== mask) throw new Error("Bangle start acknowledgement changed stream selection");
          activeMask = mask;
          startingMask = 0;
          heartbeat = setInterval(() => {
            if (!pending && !closed && !delivering) void request("ping").catch(fatal);
          }, 2e3);
          deliver();
          return bangleStreamsFromMask(activeMask);
        } catch (error) {
          startingMask = 0;
          held = void 0;
          if (!(error instanceof BangleCommandError && [2, 3].includes(error.code)) && !closed) fatal(error);
          throw error;
        }
      },
      async stop() {
        assertOpen();
        if (startingMask) throw new BangleBusyError();
        if (!activeMask) return { discardedSamples: 0 };
        if (pending) throw new BangleBusyError();
        try {
          const result = await request("stop");
          activeMask = 0;
          if (heartbeat !== void 0) clearInterval(heartbeat);
          heartbeat = void 0;
          return { discardedSamples: integer(result.discardedSamples, 0, 160, "discardedSamples") };
        } catch (error) {
          fatal(error);
          throw error;
        }
      },
      ping: () => request("ping"),
      async close() {
        end("requested");
        await closing;
      }
    });
  } catch (error) {
    end(signal?.aborted ? "aborted" : "error", error);
    await closing;
    throw error;
  }
}
export {
  BangleBusyError,
  BangleCommandError,
  BangleFrameDecoder,
  bangleBatchToSignalBlock,
  bangleCrc16,
  bangleStreamMask,
  bangleStreams,
  bangleStreamsFromMask,
  bangleUuids,
  connectBangle,
  decodeBangleBatch,
  decodeBangleControl,
  decodeBangleFrame,
  encodeBangleCommand
};
