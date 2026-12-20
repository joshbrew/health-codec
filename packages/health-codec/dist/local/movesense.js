// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/movesense/protocol.ts
var movesenseUuids = Object.freeze({ service: "34802252-7185-4d5d-b431-630e7050e8f0", write: "34800001-7185-4d5d-b431-630e7050e8f0", notify: "34800002-7185-4d5d-b431-630e7050e8f0" });
var MovesenseError = class extends Error {
  constructor(code, status, packet) {
    super(`Movesense ${code}`);
    this.code = code;
    this.status = status;
    this.packet = packet;
    this.name = "MovesenseError";
  }
  code;
  status;
  packet;
};
var movesenseInteger = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new MovesenseError("input");
  return v;
};
function movesenseBytes(input, max = 65536) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.length > max) throw new MovesenseError("input");
  return input;
}
function movesensePath(path) {
  if (typeof path !== "string" || !/^\/[A-Za-z0-9_./{}-]+$/.test(path) || path.includes("..") || path.includes("{") || path.includes("}")) throw new MovesenseError("input");
  const bytes = new TextEncoder().encode(path);
  if (bytes.length > 512) throw new MovesenseError("capacity");
  return bytes;
}
function decodeMovesenseHello(payload) {
  movesenseBytes(payload, 4096);
  if (payload[0] !== 1) throw new MovesenseError("unsupported");
  if (payload.length < 6 || payload[payload.length - 1] !== 0) throw new MovesenseError("format");
  let strings;
  try {
    strings = new TextDecoder("utf-8", { fatal: true }).decode(payload.subarray(1)).split("\0");
  } catch {
    throw new MovesenseError("format");
  }
  strings.pop();
  if (strings.length < 5 || !strings[0]) throw new MovesenseError("format");
  return { protocolVersion: 1, serialNumber: strings[0], productName: strings[1], dfuMac: strings[2], appName: strings[3], appVersion: strings[4], extraStrings: strings.slice(5), raw: payload.slice() };
}
function decodeMovesenseValue(bytes, schema) {
  movesenseBytes(bytes);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0, nodes = 0;
  const read = (s, depth) => {
    if (++nodes > 8192 || depth > 16) throw new MovesenseError("capacity");
    if (typeof s === "string") {
      const sizes = { u8: 1, i8: 1, u16: 2, i16: 2, u32: 4, i32: 4, u64: 8, i64: 8, f32: 4, f64: 8 };
      if (!Object.hasOwn(sizes, s) || offset + sizes[s] > bytes.length) throw new MovesenseError("format");
      const p = offset;
      offset += sizes[s];
      const value2 = s === "u8" ? view.getUint8(p) : s === "i8" ? view.getInt8(p) : s === "u16" ? view.getUint16(p, true) : s === "i16" ? view.getInt16(p, true) : s === "u32" ? view.getUint32(p, true) : s === "i32" ? view.getInt32(p, true) : s === "u64" ? view.getBigUint64(p, true) : s === "i64" ? view.getBigInt64(p, true) : s === "f32" ? view.getFloat32(p, true) : view.getFloat64(p, true);
      if (typeof value2 === "number" && !Number.isFinite(value2)) throw new MovesenseError("format");
      return value2;
    }
    if (!s || typeof s !== "object") throw new MovesenseError("input");
    if ("array" in s) {
      const count2 = read("u8", depth + 1);
      return Array.from({ length: count2 }, () => read(s.array, depth + 1));
    }
    if (!Array.isArray(s.fields) || s.fields.length > 128 || new Set(s.fields.map((row) => row[0])).size !== s.fields.length) throw new MovesenseError("input");
    const result = /* @__PURE__ */ Object.create(null);
    for (const [key, type] of s.fields) {
      if (!key || ["__proto__", "prototype", "constructor"].includes(key)) throw new MovesenseError("input");
      result[key] = read(type, depth + 1);
    }
    return result;
  };
  const value = read(schema, 0);
  if (offset !== bytes.length) throw new MovesenseError("format");
  return value;
}
function movesenseResource(path, schema) {
  movesensePath(path);
  return Object.freeze({ path, decode: (payload) => decodeMovesenseValue(payload, schema) });
}
var record = (...fields) => ({ fields });
var array = (item) => ({ array: item });
var movesenseResources = Object.freeze({
  /** Native ECG capabilities, current 2.3 resource order. Reject incompatible optional-field/firmware encodings rather than guess. */
  ecgInfo: movesenseResource("/Meas/ECG/Info", record(["CurrentSampleRate", "u16"], ["AvailableSampleRates", array("u16")], ["ArraySize", "u16"], ["LowPass", array("u16")], ["HighPass", array("f32")])),
  accelerometerInfo: movesenseResource("/Meas/Acc/Info", record(["SampleRates", array("u16")], ["Ranges", array("u8")])),
  accelerometerConfig: movesenseResource("/Meas/Acc/Config", record(["GRange", "u8"])),
  gyroscopeInfo: movesenseResource("/Meas/Gyro/Info", record(["SampleRates", array("u16")], ["Ranges", array("u16")])),
  gyroscopeConfig: movesenseResource("/Meas/Gyro/Config", record(["DPSRange", "i32"])),
  magnetometerInfo: movesenseResource("/Meas/Magn/Info", record(["SampleRates", array("u16")], ["Scale", array("u16")])),
  magnetometerConfig: movesenseResource("/Meas/Magn/Config", record(["Scale", "u16"])),
  imuInfo: movesenseResource("/Meas/IMU/Info", record(["SampleRates", array("u16")], ["AccRanges", array("u8")], ["GyroRanges", array("u16")], ["MagnRanges", array("u16")])),
  imuConfig: movesenseResource("/Meas/IMU/Config", record(["AccRange", "u8"], ["GyroRange", "u16"], ["MagnRange", "u16"])),
  heartRateInfo: movesenseResource("/Meas/HR/Info", record(["Min", "u16"], ["Max", "u16"], ["Accuracy", "f32"])),
  temperatureInfo: movesenseResource("/Meas/Temp/Info", record(["Min", "i32"], ["Max", "i32"], ["Accuracy", "f32"])),
  loggerState: movesenseResource("/Mem/DataLogger/State", "u8"),
  /** Microseconds since epoch as exact signed int64. Clock configuration/accuracy remain native concerns. */
  utcTime: movesenseResource("/Time", "i64"),
  detailedTime: movesenseResource("/Time/Detailed", record(["utcTime", "i64"], ["relativeTime", "u32"], ["tickRate", "u32"], ["accuracy", "u32"])),
  /** Native directory page; caller handles firmware pagination/status. Size stays exact uint64. */
  logEntries: movesenseResource("/Mem/Logbook/Entries", record(["elements", array(record(["Id", "u32"], ["ModificationTimestamp", "u32"], ["Size", "u64"]))]))
});
function movesenseStream(definition) {
  movesensePath(definition.path);
  movesenseInteger(definition.frameBytes, 1, 65536);
  if (typeof definition.decode !== "function" || definition.sampleRateHz !== void 0 && (!Number.isFinite(definition.sampleRateHz) || definition.sampleRateHz <= 0)) throw new MovesenseError("input");
  return Object.freeze({ ...definition });
}
var exact = (bytes, n) => {
  movesenseBytes(bytes);
  if (bytes.length !== n) throw new MovesenseError("format");
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
};
var rate = (n) => movesenseInteger(n, 1, 1e4);
var count = (n) => movesenseInteger(n, 1, 255);
var finite = (n) => {
  if (!Number.isFinite(n)) throw new MovesenseError("format");
  return n;
};
function ecg(sampleRateHz, options) {
  rate(sampleRateHz);
  const n = count(options.samples), unit = options.unit ?? "counts";
  if (!["counts", "mV"].includes(unit)) throw new MovesenseError("input");
  return movesenseStream({
    path: `/Meas/ECG/${sampleRateHz}${unit === "mV" ? "/mV" : ""}`,
    sampleRateHz,
    frameBytes: 4 + 4 * n,
    decode(bytes) {
      const v = exact(bytes, 4 + 4 * n), Samples = unit === "mV" ? new Float32Array(n) : new Int32Array(n);
      for (let i = 0; i < n; i++) Samples[i] = finite(unit === "mV" ? v.getFloat32(4 + 4 * i, true) : v.getInt32(4 + 4 * i, true));
      return { Timestamp: v.getUint32(0, true), Samples };
    },
    signal(native) {
      return { timestamp: native.Timestamp, channels: [{ key: "ecg", unit: unit === "mV" ? "mV" : "adc-count", values: Float64Array.from(native.Samples) }] };
    }
  });
}
function motion(kind, sampleRateHz, options) {
  rate(sampleRateHz);
  const n = count(options.samples), sets = { accelerometer: ["Acc"], gyroscope: ["Gyro"], magnetometer: ["Magn"], imu6: ["Acc", "Gyro"], imu6m: ["Acc", "Magn"], imu9: ["Acc", "Gyro", "Magn"] };
  const names = sets[kind];
  if (!names) throw new MovesenseError("input");
  const size = 4 + 12 * n * names.length;
  return movesenseStream({
    path: `/Meas/${{ accelerometer: "Acc", gyroscope: "Gyro", magnetometer: "Magn", imu6: "IMU6", imu6m: "IMU6m", imu9: "IMU9" }[kind]}/${sampleRateHz}`,
    sampleRateHz,
    frameBytes: size,
    decode(bytes) {
      const v = exact(bytes, size), result = { Timestamp: v.getUint32(0, true) };
      let offset = 4;
      for (const name of names) result[`Array${name}`] = Array.from({ length: n }, () => {
        const row = { x: finite(v.getFloat32(offset, true)), y: finite(v.getFloat32(offset + 4, true)), z: finite(v.getFloat32(offset + 8, true)) };
        offset += 12;
        return row;
      });
      return result;
    },
    signal(native) {
      const channels = [];
      for (const name of names) for (const axis of ["x", "y", "z"]) channels.push({ key: `${name.toLowerCase()}:${axis}`, unit: name === "Acc" ? "m/s^2" : name === "Gyro" ? "deg/s" : "uT", values: Float64Array.from(native[`Array${name}`], (row) => row[axis]) });
      return { timestamp: native.Timestamp, channels };
    }
  });
}
var movesenseStreams = Object.freeze({
  ecg,
  motion,
  /** Exact RR count is a firmware/frame contract, not a promise that every HR packet has this count. Variable layouts need a verified custom adapter. */
  heartRate(options) {
    const n = count(options.rrCount);
    return movesenseStream({ path: "/Meas/HR", frameBytes: 4 + 2 * n, decode(bytes) {
      const v = exact(bytes, 4 + 2 * n);
      return { average: finite(v.getFloat32(0, true)), rrData: Uint16Array.from({ length: n }, (_, i) => v.getUint16(4 + 2 * i, true)) };
    } });
  },
  /** Generated SBEM order is Measurement then Timestamp, unlike the resource YAML property order. */
  temperature() {
    return movesenseStream({ path: "/Meas/Temp", frameBytes: 8, decode(bytes) {
      const v = exact(bytes, 8);
      return { Measurement: finite(v.getFloat32(0, true)), Timestamp: v.getUint32(4, true) };
    } });
  }
});
function movesenseReadingToSignalBlock(reading, stream) {
  if (reading.path !== stream.path || !stream.signal || !stream.sampleRateHz) throw new MovesenseError("unsupported");
  const signal = stream.signal(reading.native);
  return { source: createSource(reading.source), streamId: stream.path, sequence: reading.sequence, sampleRateHz: stream.sampleRateHz, startTimeMs: signal.timestamp, clockId: `movesense:${reading.source.connectionId}:relative-ms`, channels: signal.channels };
}

// src/integrations/movesense/client.ts
var usedLinks = /* @__PURE__ */ new WeakSet();
async function connectMovesense(input) {
  const options = { ...input }, source = createSource(options.source);
  if (typeof options.expectedSerial !== "string" || !options.expectedSerial.trim() || options.expectedSerial.length > 128 || typeof options.openLink !== "function" || typeof options.onReading !== "function") throw new MovesenseError("input");
  const timeout = movesenseInteger(options.timeoutMs ?? 1e4, 1, 3e5), fragmentTimeout = movesenseInteger(options.fragmentTimeoutMs ?? 2e3, 1, 6e4), maxCount = movesenseInteger(options.maxBufferedReadings ?? 4, 1, 64), maxBytes = movesenseInteger(options.maxBufferedBytes ?? 1048576, 1, 67108864), maxPacket = movesenseInteger(options.maxNotificationBytes ?? 512, 4, 65536);
  const life = new AbortController(), slots = /* @__PURE__ */ new Map(), cancellation = /* @__PURE__ */ new Set();
  let link, closed = false, closing, closingStarted = false, terminalError, reference = 0, received = 0, pendingCount = 0, pendingBytes = 0, tail = Promise.resolve();
  let command;
  let download;
  const check = (duringClose = false) => {
    if (closed || closingStarted && !duringClose) throw terminalError ?? new MovesenseError("closed");
    if (options.signal?.aborted && !duringClose) throw new MovesenseError("aborted");
  };
  function deadline(work, ms = timeout) {
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (e, v) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancellation.delete(cancel);
        e ? reject(e) : resolve(v);
      }, cancel = (e) => finish(e), timer = setTimeout(() => finish(new MovesenseError("deadline")), ms);
      cancellation.add(cancel);
      work.then((v) => finish(void 0, v), (e) => finish(e instanceof MovesenseError ? e : new MovesenseError("transport")));
    });
  }
  function fail(error) {
    if (closed || closingStarted) return;
    const clean = error instanceof MovesenseError ? error : new MovesenseError("transport");
    terminalError = clean;
    command?.finish(clean);
    download?.finish(clean);
    void close(true).catch(() => {
    });
    try {
      options.onError?.(clean);
    } catch {
    }
  }
  const nextReference = () => {
    if (reference >= 255) throw new MovesenseError("capacity");
    return ++reference;
  };
  const status = (r) => {
    if (r.status < 200 || r.status >= 300) throw new MovesenseError("status", r.status, r.raw);
    return r;
  };
  async function request(code, data = new Uint8Array(), referenceCode, duringClose = false) {
    check(duringClose);
    if (command) throw new MovesenseError("busy");
    if (download && referenceCode !== download.reference) throw new MovesenseError("busy");
    if (!link || data.length + 2 > link.maxWriteBytes) throw new MovesenseError("capacity");
    const ref = referenceCode ?? nextReference();
    const bytes = new Uint8Array(data.length + 2);
    bytes[0] = code;
    bytes[1] = ref;
    bytes.set(data, 2);
    let resolve, reject;
    const response = new Promise((yes, no) => {
      resolve = yes;
      reject = no;
    });
    void response.catch(() => {
    });
    const waiting = { reference: ref, code, finish: (e, r) => {
      if (command !== waiting) return;
      command = void 0;
      e ? reject(e) : resolve(r);
    } };
    command = waiting;
    try {
      const write = Promise.resolve().then(() => {
        check(duringClose);
        return link.write(bytes);
      });
      const result = await deadline(Promise.all([write, response]).then(([, r]) => r), duringClose ? Math.min(timeout, 2e3) : timeout);
      check(duringClose);
      return result;
    } catch (e) {
      const clean = e instanceof MovesenseError ? e : new MovesenseError("transport");
      waiting.finish(clean);
      if (!duringClose) fail(clean);
      throw clean;
    }
  }
  function deliver(slot, reading) {
    if (closed || closingStarted) return;
    const bytes = reading.payload.byteLength + reading.packets.reduce((sum, p) => sum + p.byteLength, 0) + 1024;
    if (pendingCount >= maxCount || pendingBytes + bytes > maxBytes) {
      fail(new MovesenseError("capacity"));
      return;
    }
    pendingCount++;
    pendingBytes += bytes;
    tail = tail.then(async () => {
      if (closed || closingStarted || slots.get(reading.reference) !== slot) return;
      const native = await deadline(Promise.resolve().then(() => slot.stream.decode(reading.payload)));
      if (closed || closingStarted || slots.get(reading.reference) !== slot) return;
      await deadline(Promise.resolve(options.onReading({ ...reading, native })));
    }).catch(fail).finally(() => {
      pendingCount--;
      pendingBytes -= bytes;
    });
  }
  function packet(input2) {
    if (closed) return;
    try {
      movesenseBytes(input2, maxPacket);
      if (input2.length < 2) throw new MovesenseError("format");
      const raw = input2.slice(), type = raw[0], ref = raw[1];
      if (![1, 2, 3].includes(type)) throw new MovesenseError("unsupported");
      if (type === 1) {
        if (!command || command.reference !== ref) return;
        const isHello = command.code === 0;
        if (!isHello && raw.length < 4) throw new MovesenseError("format");
        const payload = raw.slice(isHello ? 2 : 4);
        command.finish(void 0, { reference: ref, status: isHello ? 200 : new DataView(raw.buffer).getUint16(2, true), data: payload, payload, raw });
        return;
      }
      if (closingStarted) return;
      if (download?.reference === ref) {
        if (raw.length < 6) throw new MovesenseError("format");
        const offset = new DataView(raw.buffer).getUint32(2, true), payload = raw.slice(6), d = download;
        if (d.ended) {
          if (!payload.length && offset === d.offset) return;
          throw new MovesenseError("integrity");
        }
        if (offset === 4294967295) {
          if (payload.length < 2) throw new MovesenseError("format");
          throw new MovesenseError("status", new DataView(payload.buffer).getInt16(0, true), raw);
        }
        if (offset !== d.offset) throw new MovesenseError("integrity", void 0, raw);
        if (d.bytes + raw.length > 2 * d.max + 65536 || d.packets.length >= 65536 || payload.length > d.max - d.offset) throw new MovesenseError("capacity");
        d.packets.push(raw);
        d.bytes += raw.length;
        if (!payload.length) {
          if (d.expectedBytes !== void 0 && BigInt(d.offset) !== d.expectedBytes) throw new MovesenseError("integrity", void 0, raw);
          d.ended = true;
          d.finish();
        } else {
          d.chunks.push(payload);
          d.offset += payload.length;
        }
        return;
      }
      const slot = slots.get(ref);
      if (!slot) return;
      if (type === 2) {
        if (slot.partial) throw new MovesenseError("integrity");
        const timer = setTimeout(() => fail(new MovesenseError("deadline")), fragmentTimeout);
        slot.partial = { bytes: new Uint8Array(slot.stream.frameBytes), length: 0, packets: [], timer };
      } else if (!slot.partial) throw new MovesenseError("integrity");
      const p = slot.partial, body = raw.subarray(2);
      if (!body.length || body.length > p.bytes.length - p.length || p.packets.length >= 2) throw new MovesenseError("format");
      p.bytes.set(body, p.length);
      p.length += body.length;
      p.packets.push(raw);
      if (p.length === p.bytes.length) {
        clearTimeout(p.timer);
        slot.partial = void 0;
        const receipt = (options.clock ?? Date.now)();
        if (!Number.isFinite(receipt)) throw new MovesenseError("input");
        const reading = { source, path: slot.stream.path, reference: ref, sequence: slot.sequence++, native: void 0, payload: p.bytes, packets: p.packets, receivedTimeMs: receipt, timing: "native-clock-unmodified", lossDetection: "no-sequence-or-checksum" };
        received++;
        if (slot.confirmed) deliver(slot, reading);
        else {
          const early = [...slots.values()].flatMap((s) => s.early), earlyBytes = early.reduce((n, r) => n + r.payload.length + r.packets.reduce((a, p2) => a + p2.length, 0) + 1024, 0), size = reading.payload.length + reading.packets.reduce((n, p2) => n + p2.length, 0) + 1024;
          if (early.length + pendingCount >= maxCount || earlyBytes + pendingBytes + size > maxBytes) throw new MovesenseError("capacity");
          slot.early.push(reading);
        }
      }
    } catch (error) {
      fail(error);
    }
  }
  async function unsubscribe(ref, duringClose = false) {
    check(duringClose);
    const slot = slots.get(ref);
    if (!slot) throw new MovesenseError("input");
    const result = status(await request(2, new Uint8Array(), ref, duringClose));
    if (slot.partial) clearTimeout(slot.partial.timer);
    slots.delete(ref);
    return result;
  }
  async function close(force = false) {
    if (closing) return closing;
    closingStarted = true;
    options.signal?.removeEventListener("abort", abort);
    const interrupted = !!command || !!download;
    const reason = terminalError ?? new MovesenseError(options.signal?.aborted ? "aborted" : "closed");
    command?.finish(reason);
    download?.finish(reason);
    for (const cancel of [...cancellation]) cancel(reason);
    closing = (async () => {
      let forced = force || interrupted, unsubscribed = 0;
      if (!forced && link && !link.closed) {
        for (const ref of slots.keys()) {
          try {
            await unsubscribe(ref, true);
            unsubscribed++;
          } catch {
            forced = true;
            break;
          }
        }
      }
      closed = true;
      for (const slot of slots.values()) if (slot.partial) clearTimeout(slot.partial.timer);
      slots.clear();
      if (forced) life.abort();
      if (link) {
        try {
          const report = await deadline(link.close(), Math.min(timeout, 2e3));
          forced ||= report.forced || !link.closed;
        } catch {
          forced = true;
        }
      }
      life.abort();
      for (const cancel of [...cancellation]) cancel(reason);
      return { forced, unsubscribed, linkClosed: !!link?.closed };
    })();
    return closing;
  }
  const abort = () => fail(new MovesenseError("aborted"));
  options.signal?.addEventListener("abort", abort, { once: true });
  try {
    check();
    const opening = Promise.resolve().then(() => options.openLink(life.signal, packet, fail)).then(async (candidate) => {
      if (!candidate || typeof candidate.write !== "function" || typeof candidate.close !== "function" || candidate.closed || usedLinks.has(candidate)) throw new MovesenseError("ownership");
      usedLinks.add(candidate);
      if (closed || closingStarted) {
        await candidate.close();
        throw new MovesenseError("closed");
      }
      link = candidate;
      movesenseInteger(candidate.maxWriteBytes, 2, 512);
      return candidate;
    });
    await deadline(opening);
    check();
    await deadline(link.ready);
    check();
    const helloResponse = await request(0), hello = decodeMovesenseHello(helloResponse.payload);
    if (hello.serialNumber !== options.expectedSerial) throw new MovesenseError("identity");
    return Object.freeze({
      hello,
      helloResponse,
      source,
      link,
      get closed() {
        return closed || closingStarted;
      },
      close: () => close(),
      getRaw: (path) => request(4, movesensePath(path)),
      async get(resource) {
        const r = status(await request(4, movesensePath(resource.path)));
        try {
          return { ...r, data: resource.decode(r.payload) };
        } catch (error) {
          throw new MovesenseError(error instanceof MovesenseError ? error.code : "format", void 0, r.raw);
        }
      },
      async subscribe(stream) {
        check();
        if (slots.size >= 4 || download) throw new MovesenseError("busy");
        movesenseInteger(stream.frameBytes, 1, 65536);
        if (typeof stream.decode !== "function") throw new MovesenseError("input");
        const path = movesensePath(stream.path), ref = nextReference(), slot = { stream: { ...stream }, confirmed: false, early: [], sequence: 0 };
        if (path.length + 2 > link.maxWriteBytes) throw new MovesenseError("capacity");
        slots.set(ref, slot);
        try {
          const response = status(await request(1, path, ref));
          check();
          slot.confirmed = true;
          for (const reading of slot.early) deliver(slot, reading);
          slot.early = [];
          return Object.freeze({ reference: ref, path: stream.path, response, unsubscribe: () => unsubscribe(ref) });
        } catch (error) {
          if (slot.partial) clearTimeout(slot.partial.timer);
          slots.delete(ref);
          if (slot.early.length) fail(new MovesenseError("integrity"));
          throw error;
        }
      },
      async fetchLog(logId, bounds = {}) {
        check();
        movesenseInteger(logId, 0, 4294967295);
        if (slots.size || download || command) throw new MovesenseError("busy");
        const max = movesenseInteger(bounds.maxBytes ?? 16777216, 1, 268435456), ms = movesenseInteger(bounds.timeoutMs ?? 6e4, 1, 3e5), ref = nextReference(), data = new Uint8Array(4);
        new DataView(data.buffer).setUint32(0, logId, true);
        let yes, no;
        const done = new Promise((resolve, reject) => {
          yes = resolve;
          no = reject;
        });
        void done.catch(() => {
        });
        if (bounds.expectedBytes !== void 0 && (typeof bounds.expectedBytes !== "bigint" || bounds.expectedBytes < 0n || bounds.expectedBytes > BigInt(max))) throw new MovesenseError("capacity");
        const d = { reference: ref, offset: 0, chunks: [], packets: [], bytes: 0, max, expectedBytes: bounds.expectedBytes, ended: false, finish: (e) => {
          e ? no(e) : yes();
        } };
        download = d;
        try {
          await deadline((async () => {
            status(await request(3, data, ref));
            await done;
          })(), ms);
          check();
          const bytes = new Uint8Array(d.offset);
          let offset = 0;
          for (const chunk of d.chunks) {
            bytes.set(chunk, offset);
            offset += chunk.length;
          }
          return { logId, bytes, packets: d.packets, complete: true };
        } catch (error) {
          fail(error);
          throw error;
        } finally {
          if (download === d) download = void 0;
        }
      },
      clearLogbook: () => request(5).then(status),
      setLoggerConfig: async (paths) => {
        if (!Array.isArray(paths) || paths.length > 32 || new Set(paths).size !== paths.length) throw new MovesenseError("input");
        const encoded = paths.map(movesensePath), bytes = new Uint8Array(encoded.reduce((n, p) => n + p.length + 1, 0));
        let offset = 0;
        for (const p of encoded) {
          bytes.set(p, offset);
          offset += p.length + 1;
        }
        return status(await request(6, bytes));
      },
      setLoggerState: (state) => {
        if (state !== 2 && state !== 3) throw new MovesenseError("input");
        return request(9, Uint8Array.of(state)).then(status);
      },
      setSystemMode: (mode) => request(7, Uint8Array.of(movesenseInteger(mode, 0, 255))).then(status),
      setUtcTime: (us) => {
        if (typeof us !== "bigint" || us < 0n || us > 0xffffffffffffffffn) throw new MovesenseError("input");
        const data = new Uint8Array(8);
        new DataView(data.buffer).setBigUint64(0, us, true);
        return request(8, data).then(status);
      },
      stats: () => ({ received, pendingReadings: pendingCount, retainedBytes: pendingBytes, referencesUsed: reference })
    });
  } catch (error) {
    await close(true);
    throw error instanceof MovesenseError ? error : new MovesenseError("transport");
  }
}

// src/integrations/movesense/bluetooth.ts
var owners = /* @__PURE__ */ new Map();
async function openMovesenseBle(options, onPacket, onError) {
  options = { ...options };
  const timeout = movesenseInteger(options.operationTimeoutMs ?? 1e4, 1, 6e4), maxWriteBytes = movesenseInteger(options.maxWriteBytes ?? 20, 20, 512), token = {};
  let device, gatt, notify, write, closed = false, writing = false, notifications = false, owned = false, closing;
  const pending = /* @__PURE__ */ new Set(), cancels = /* @__PURE__ */ new Set();
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const check = () => {
    if (closed || options.signal?.aborted) throw new MovesenseError(options.signal?.aborted ? "aborted" : "closed");
  };
  const bounded = (p) => new Promise((resolve, reject) => {
    let done = false;
    const finish = (e, v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancels.delete(cancel);
      e ? reject(e) : resolve(v);
    }, cancel = (e) => finish(e), timer = setTimeout(() => {
      finish(new MovesenseError("deadline"));
      void close();
    }, timeout);
    cancels.add(cancel);
    track(p).then((v) => finish(void 0, v), () => finish(new MovesenseError("transport")));
  });
  const listener = () => {
    if (closed) return;
    try {
      const v = notify?.value;
      if (!(v instanceof DataView) || !(v.buffer instanceof ArrayBuffer) || !v.byteLength || v.byteLength > 512) throw new MovesenseError("format");
      onPacket(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    } catch (e) {
      onError(e);
    }
  };
  const disconnected = () => {
    if (!closed) {
      onError(new MovesenseError("transport"));
      void close();
    }
  };
  const abort = () => {
    onError(new MovesenseError("aborted"));
    void close();
  };
  async function close() {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", abort);
    device?.removeEventListener("gattserverdisconnected", disconnected);
    notify?.removeEventListener("characteristicvaluechanged", listener);
    for (const cancel of [...cancels]) cancel(new MovesenseError("closed"));
    closing = (async () => {
      let forced = false;
      if (owned) {
        try {
          (gatt ?? device?.gatt)?.disconnect();
        } catch {
          forced = true;
        }
      }
      const settled = Promise.allSettled([...pending]);
      let timer;
      const done = await Promise.race([settled.then(() => true), new Promise((resolve) => {
        timer = setTimeout(() => resolve(false), Math.min(timeout, 2e3));
      })]);
      clearTimeout(timer);
      if (!done) forced = true;
      if (owned && device) {
        try {
          (gatt ?? device.gatt)?.disconnect();
        } catch {
          forced = true;
        }
        if ((gatt ?? device.gatt)?.connected) forced = true;
        if (!forced && owners.get(device.id) === token) owners.delete(device.id);
      }
      return { forced };
    })();
    return closing;
  }
  options.signal?.addEventListener("abort", abort, { once: true });
  try {
    check();
    const bluetooth = options.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
    if (!options.device && (!bluetooth || !options.bluetooth && !globalThis.isSecureContext)) throw new MovesenseError("unsupported");
    device = options.device ?? await bounded(bluetooth.requestDevice({ filters: [{ namePrefix: "Movesense" }], optionalServices: [movesenseUuids.service] }));
    check();
    if (!device.gatt || typeof device.id !== "string" || !device.id || device.gatt.connected || owners.has(device.id)) throw new MovesenseError("ownership");
    owners.set(device.id, token);
    owned = true;
    device.addEventListener("gattserverdisconnected", disconnected);
    gatt = await bounded(Promise.resolve().then(async () => {
      check();
      const value = await device.gatt.connect();
      if (closed) {
        value.disconnect();
        throw new MovesenseError("closed");
      }
      return value;
    }));
    check();
    const service = await bounded(gatt.getPrimaryService(movesenseUuids.service));
    check();
    write = await bounded(service.getCharacteristic(movesenseUuids.write));
    check();
    notify = await bounded(service.getCharacteristic(movesenseUuids.notify));
    check();
    notify.addEventListener("characteristicvaluechanged", listener);
    await bounded(notify.startNotifications());
    notifications = true;
    check();
    return Object.freeze({
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      maxWriteBytes,
      async write(bytes) {
        check();
        movesenseBytes(bytes, maxWriteBytes);
        if (bytes.length < 2) throw new MovesenseError("input");
        if (writing) throw new MovesenseError("busy");
        const own = bytes.slice();
        writing = true;
        try {
          await bounded(Promise.resolve().then(() => {
            check();
            return write.writeValueWithResponse(own);
          }));
          check();
        } catch (e) {
          onError(e);
          void close();
          throw e;
        } finally {
          writing = false;
        }
      },
      async close() {
        if (!closed && notifications && notify && !pending.size) {
          notifications = false;
          try {
            await bounded(notify.stopNotifications());
          } catch {
          }
        }
        return close();
      }
    });
  } catch (error) {
    await close();
    throw error instanceof MovesenseError ? error : new MovesenseError("transport");
  }
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};
var bound = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError("Invalid local buffer bounds");
  return value;
};
function callbackDevice(options) {
  options = { ...options };
  const capacity = bound(options.maxBufferedReadings ?? 4, 1, 64), byteLimit = bound(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (typeof options.connect !== "function" || typeof options.retainedBytes !== "function" || !options.routes || options.bufferWhileIdle !== void 0 && typeof options.bufferWhileIdle !== "boolean")
    throw new TypeError("Invalid callback source");
  const routes = /* @__PURE__ */ new Map();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (!Object.hasOwn(healthGetters, metric) || !route || typeof route.select !== "function" || route.start !== void 0 && typeof route.start !== "function" || route.stop !== void 0 && typeof route.stop !== "function")
      throw new TypeError("Invalid local route");
    routes.set(metric, Object.freeze({ ...route }));
  }
  if (!routes.size) throw new TypeError("At least one local metric is required");
  let current, opening = false;
  const stats = (s) => Object.freeze({
    retainedReadings: s ? s.count + (s.held ? 1 : 0) : 0,
    retainedBytes: s?.bytes ?? 0,
    received: s?.received ?? 0,
    delivered: s?.delivered ?? 0,
    ignored: s?.ignored ?? 0,
    discarded: s?.discarded ?? 0
  });
  function release(s, entry) {
    if (entry) {
      s.bytes -= entry.bytes;
      entry.ack();
    }
  }
  function shift(s) {
    if (!s.count) return;
    const entry = s.entries[s.head];
    s.entries[s.head] = void 0;
    s.head = (s.head + 1) % capacity;
    s.count--;
    return entry;
  }
  function clear(s) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    while (s.count) {
      s.discarded++;
      release(s, shift(s));
    }
  }
  async function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.wait?.reject(s.error);
    s.wait = void 0;
    clear(s);
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(s, error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")).catch(
      () => {
      }
    );
  };
  async function push(s, value) {
    if (s.closed) throw s.error ?? new LocalDeviceError("closed");
    s.received++;
    try {
      if (s.route && s.connection && s.route.select(value, s.connection) === void 0 || !s.route && options.bufferWhileIdle === false) {
        s.ignored++;
        return;
      }
      const bytes = bound(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes > byteLimit)
        throw new LocalDeviceError("capacity");
      let ack;
      const credit = new Promise((resolve) => ack = resolve), entry = { value, bytes, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes;
      s.wait?.resolve();
      s.wait = void 0;
      await credit;
    } catch (error) {
      fail(s, error);
      throw error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error");
    }
  }
  async function take(s, route) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    for (; ; ) {
      if (s.closed) throw s.error ?? new LocalDeviceError("closed");
      const entry = shift(s);
      if (entry) {
        let data;
        try {
          data = route.select(entry.value, s.connection);
          if (data && typeof data.then === "function")
            throw new LocalDeviceError("invalid-output");
        } catch (error) {
          release(s, entry);
          fail(s, error);
          throw error;
        }
        if (data === void 0) {
          s.ignored++;
          release(s, entry);
          continue;
        }
        s.held = entry;
        s.delivered++;
        return { entry, data };
      }
      await new Promise((resolve, reject) => s.wait = { resolve, reject });
    }
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.closed || s.connection !== context.session || !route) throw new LocalDeviceError("closed");
    if (s.busy) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.busy = true;
    s.route = route;
    const aborted = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", aborted, { once: true });
    try {
      await route.start?.(s.connection);
      if (context.signal.aborted || s.closed) throw s.error ?? new LocalDeviceError("aborted");
      while (!s.closed) {
        const { entry, data } = await take(s, route);
        yield healthReading(data, entry.value);
      }
      if (s.error) throw s.error;
    } finally {
      try {
        if (!s.closed) s.lastStop = await route.stop?.(s.connection);
      } catch (error) {
        fail(s, error);
        throw error;
      } finally {
        context.signal.removeEventListener("abort", aborted);
        if (s.held) {
          release(s, s.held);
          s.held = void 0;
        }
        if (options.bufferWhileIdle === false) clear(s);
        s.route = void 0;
        s.busy = false;
      }
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection || current.closed || current.connection.closed)
        throw new LocalDeviceError("closed");
      return current.connection;
    },
    bufferStats: () => stats(current),
    get lastStopResult() {
      return current?.lastStop;
    },
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  const definition = {
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (opening || current && (!current.closed || current.closePending))
        throw new LocalDeviceError("busy");
      opening = true;
      const s = {
        life: new AbortController(),
        closed: false,
        busy: false,
        closePending: false,
        entries: new Array(capacity),
        head: 0,
        count: 0,
        bytes: 0,
        received: 0,
        delivered: 0,
        ignored: 0,
        discarded: 0
      };
      current = s;
      const aborted = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", aborted, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const connection = await options.connect(
          input,
          { push: (value) => push(s, value), fail: (error) => fail(s, error) },
          s.life.signal
        );
        if (s.closed || context.signal.aborted) {
          s.lastClose = await connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.connection = connection;
        return healthReady(connection);
      } catch (error) {
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        opening = false;
        context.signal.removeEventListener("abort", aborted);
      }
    },
    async disconnect(context) {
      const s = current;
      if (s && s.connection === context.session) await close(s);
    }
  };
  return Object.freeze(definition);
}

// src/api/local-utils.ts
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/integrations/movesense/device.ts
function movesenseDevice(mapping, options = {}) {
  options = { ...options };
  const selected = mapping, keys = metricKeys(mapping), streams = Object.fromEntries(keys.map((key) => {
    const stream = selected[key];
    if (!stream) throw new MovesenseError("input");
    return [key, movesenseStream({ ...stream })];
  }));
  const subscriptions = /* @__PURE__ */ new WeakMap();
  const routes = Object.fromEntries(keys.map((key) => [key, { select: (r) => r.path === streams[key].path ? r.native : void 0, start: async (c) => {
    if (subscriptions.has(c)) throw new MovesenseError("busy");
    subscriptions.set(c, await c.subscribe(streams[key]));
  }, stop: async (c) => {
    const subscription = subscriptions.get(c);
    if (subscription) {
      const response = await subscription.unsubscribe();
      subscriptions.delete(c);
      return response;
    }
  } }]));
  return callbackDevice({
    id: "movesense",
    transport: "movesense-gsp",
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    routes,
    retainedBytes: (r) => r.payload.byteLength + r.packets.reduce((n, p) => n + p.byteLength, 0) + 1024,
    async connect(input, callbacks, signal) {
      if (options.expectedSerial && input.expectedSerial && options.expectedSerial !== input.expectedSerial || options.source && input.source && ["targetUserId", "connectionId", "deviceId", "transport"].some((k) => options.source[k] !== input.source[k])) throw new MovesenseError("identity");
      const source = options.source ?? input.source, expectedSerial = options.expectedSerial ?? input.expectedSerial, openLink = options.openLink ?? input.openLink;
      if (!source || !expectedSerial || !openLink) throw new MovesenseError("input");
      const connection = await connectMovesense({ ...options, source, expectedSerial, openLink, signal, onReading: callbacks.push, onError: callbacks.fail });
      let lastCloseReport;
      return Object.freeze(Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(connection), close: { value: async () => {
        lastCloseReport = await connection.close();
      } }, lastCloseReport: { get: () => lastCloseReport } }));
    }
  });
}

// src/integrations/movesense/log.ts
var utf8 = new TextDecoder("utf-8", { fatal: true });
function text(bytes) {
  try {
    return utf8.decode(bytes);
  } catch {
    throw new MovesenseError("format");
  }
}
function descriptor(bytes, maxFields) {
  if (bytes.length < 3) throw new MovesenseError("format");
  const id = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength
  ).getUint16(0, true);
  if (!id || id === 65535) throw new MovesenseError("format");
  const original = text(bytes.subarray(2, bytes.at(-1) === 0 ? -1 : void 0));
  if (original.includes("\0")) throw new MovesenseError("format");
  const tags = /* @__PURE__ */ new Map();
  for (const line of original.split(/\r?\n/)) {
    const m = /^<(PTH|FRM|MOD|GRP)>(.*)$/.exec(line);
    if (!m || tags.has(m[1])) throw new MovesenseError("unsupported");
    tags.set(m[1], m[2].trim());
  }
  if (tags.has("GRP")) {
    if (tags.size !== 1 || !/^\d+(?:\s*,\s*\d+)*$/.test(tags.get("GRP")))
      throw new MovesenseError("format");
    let count2 = 1;
    for (const char of tags.get("GRP"))
      if (char === "," && ++count2 > maxFields)
        throw new MovesenseError("capacity");
    const children = tags.get("GRP").split(",").map(Number);
    if (children.some((n) => !Number.isInteger(n) || n < 1 || n >= 65535))
      throw new MovesenseError("format");
    return Object.freeze({
      id,
      text: original,
      children: Object.freeze(children)
    });
  }
  const path = tags.get("PTH");
  if (!path) throw new MovesenseError("format");
  if (path === "[" || path === "]") {
    if (tags.size !== 1) throw new MovesenseError("format");
    return Object.freeze({ id, text: original, path });
  }
  const frm = tags.get("FRM")?.split(",").map((s) => s.trim());
  if (!frm?.[0] || frm.length > 2 || frm.length === 2 && !/^nillable=\S+$/.test(frm[1]))
    throw new MovesenseError("format");
  return Object.freeze({
    id,
    text: original,
    path,
    format: frm[0],
    modifier: tags.get("MOD"),
    nullValue: frm[1]?.slice(9)
  });
}
var widths = Object.freeze({
  bool: 1,
  uint8: 1,
  int8: 1,
  uint16: 2,
  int16: 2,
  uint32: 4,
  int32: 4,
  uint64: 8,
  int64: 8,
  float32: 4,
  float64: 8
});
function readValue(view, p, format) {
  switch (format) {
    case "bool": {
      const n = view.getUint8(p);
      if (n > 1) throw new MovesenseError("format");
      return n === 1;
    }
    case "uint8":
      return view.getUint8(p);
    case "int8":
      return view.getInt8(p);
    case "uint16":
      return view.getUint16(p, true);
    case "int16":
      return view.getInt16(p, true);
    case "uint32":
      return view.getUint32(p, true);
    case "int32":
      return view.getInt32(p, true);
    case "uint64":
      return view.getBigUint64(p, true);
    case "int64":
      return view.getBigInt64(p, true);
    case "float32":
      return view.getFloat32(p, true);
    case "float64":
      return view.getFloat64(p, true);
    default:
      throw new MovesenseError("unsupported");
  }
}
function interpreted(rawValue, d) {
  if (d.nullValue !== void 0) {
    let sentinel;
    try {
      if (typeof rawValue === "bigint") {
        if (!/^[+-]?\d+$/.test(d.nullValue)) throw new Error();
        sentinel = BigInt(d.nullValue);
      } else if (typeof rawValue === "number") {
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(
          d.nullValue
        ) && !/^[+-]?(?:nan|inf(?:inity)?)$/i.test(d.nullValue))
          throw new Error();
        sentinel = /^[+-]?nan$/i.test(d.nullValue) ? NaN : /^[+-]?inf(?:inity)?$/i.test(d.nullValue) ? d.nullValue.startsWith("-") ? -Infinity : Infinity : Number(d.nullValue);
        if (d.format === "float32") sentinel = Math.fround(sentinel);
      } else throw new Error();
    } catch {
      return { validity: "unsupported-conversion" };
    }
    if (rawValue === sentinel || typeof rawValue === "number" && Number.isNaN(rawValue) && Number.isNaN(sentinel))
      return { value: null, validity: "native-null" };
  }
  if (typeof rawValue === "number" && !Number.isFinite(rawValue))
    return { value: rawValue, validity: "nonfinite" };
  const expression = d.modifier?.split(",")[0].trim();
  if (!expression || expression === "x")
    return { value: rawValue, validity: "valid" };
  const m = /^x\s*([+*/-])\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)[fF]?$/.exec(
    expression
  );
  if (!m || typeof rawValue !== "number" || !Number.isFinite(Number(m[2])) || m[1] === "/" && Number(m[2]) === 0)
    return { validity: "unsupported-conversion" };
  const c = Number(m[2]), value = m[1] === "*" ? rawValue * c : m[1] === "/" ? rawValue / c : m[1] === "+" ? rawValue + c : rawValue - c;
  return { value, validity: Number.isFinite(value) ? "valid" : "nonfinite" };
}
function* readMovesenseLog(bytes, options = {}) {
  const maxInput = movesenseInteger(
    options.maxInputBytes ?? 16 * 1024 ** 2,
    8,
    256 * 1024 ** 2
  );
  const maxChunk = movesenseInteger(
    options.maxChunkBytes ?? 1024 ** 2,
    2,
    16 * 1024 ** 2
  );
  const maxChunks = movesenseInteger(options.maxChunks ?? 1e6, 1, 4e6);
  const maxDescriptors = movesenseInteger(
    options.maxDescriptors ?? 4096,
    1,
    65535
  );
  const maxDescriptorBytes = movesenseInteger(
    options.maxDescriptorBytes ?? 2 * 1024 ** 2,
    2,
    16 * 1024 ** 2
  );
  const maxFields = movesenseInteger(options.maxFields ?? 4096, 1, 65536);
  movesenseBytes(bytes, 256 * 1024 ** 2);
  const descriptors = options.descriptors;
  if (descriptors !== void 0) movesenseBytes(descriptors, 256 * 1024 ** 2);
  if (bytes.length + (descriptors?.length ?? 0) > maxInput)
    throw new MovesenseError("capacity");
  const table = /* @__PURE__ */ new Map();
  let chunks = 0, descriptorBytes = 0;
  const cache = /* @__PURE__ */ new Map();
  let cachedFields = 0;
  const abort = () => {
    if (options.signal?.aborted) throw new MovesenseError("aborted");
  };
  const flattened = (id) => {
    const cached = cache.get(id);
    if (cached) return cached;
    const result = [], visiting = /* @__PURE__ */ new Set();
    let nodes = 0;
    const walk = (n, depth) => {
      abort();
      if (++nodes > maxFields * 4 || depth > 32 || result.length >= maxFields)
        throw new MovesenseError("capacity");
      if (visiting.has(n)) throw new MovesenseError("format");
      const d = table.get(n);
      if (!d) return false;
      if (d.children) {
        visiting.add(n);
        for (const child of d.children)
          if (!walk(child, depth + 1)) return false;
        visiting.delete(n);
      } else result.push(d);
      return true;
    };
    if (!walk(id, 0)) return void 0;
    if (cachedFields + result.length <= maxFields) {
      cache.set(id, result);
      cachedFields += result.length;
    }
    return result;
  };
  const sources = descriptors ? [
    ["descriptors", descriptors],
    ["data", bytes]
  ] : [["data", bytes]];
  for (const [origin, input] of sources) {
    abort();
    const header = text(input.subarray(0, 8));
    if (header !== "SBEM0103" && header !== "SBEM0112")
      throw new MovesenseError("unsupported");
    const version = header, view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    let p = 8;
    const word = (size) => {
      if (p >= input.length) throw new MovesenseError("format");
      const short = input[p++];
      if (short !== 255) return short;
      if (p + size > input.length) throw new MovesenseError("format");
      const n = size === 2 ? view.getUint16(p, true) : view.getUint32(p, true);
      p += size;
      return n;
    };
    while (p < input.length) {
      abort();
      if (++chunks > maxChunks) throw new MovesenseError("capacity");
      const offset = p, id = word(2), length = word(4), start = p;
      if (length > maxChunk) throw new MovesenseError("capacity");
      if (p + length > input.length || id === 65535)
        throw new MovesenseError("format");
      p += length;
      const raw = {
        offset,
        origin,
        version,
        header: Uint8Array.from(input.subarray(offset, start)),
        payload: Uint8Array.from(input.subarray(start, p))
      };
      if (id === 0) {
        const d = descriptor(raw.payload, maxFields), old = table.get(d.id);
        if (old && old.text !== d.text) throw new MovesenseError("integrity");
        if (!old) {
          descriptorBytes += length;
          if (table.size >= maxDescriptors || descriptorBytes > maxDescriptorBytes)
            throw new MovesenseError("capacity");
          table.set(d.id, d);
          cache.clear();
          cachedFields = 0;
        }
        yield { kind: "descriptor", data: d, raw };
        continue;
      }
      if (origin === "descriptors") throw new MovesenseError("format");
      const flat = flattened(id);
      if (!flat) {
        yield {
          kind: "data",
          data: { id, status: "unknown-descriptor", fields: [] },
          raw
        };
        continue;
      }
      if (flat.some(
        (d) => d.path !== "[" && d.path !== "]" && d.format !== "utf8" && !Object.hasOwn(widths, d.format ?? "")
      )) {
        yield {
          kind: "data",
          data: { id, status: "unsupported-format", fields: [] },
          raw
        };
        continue;
      }
      const fields = [];
      let cursor = start, arrays = 0;
      for (const d of flat) {
        abort();
        if (d.path === "[" || d.path === "]") {
          arrays += d.path === "[" ? 1 : -1;
          if (arrays < 0 || arrays > 32) throw new MovesenseError("format");
          fields.push({
            descriptor: d,
            kind: d.path === "[" ? "array-begin" : "array-end",
            offset: cursor - start,
            byteLength: 0,
            validity: "marker"
          });
          continue;
        }
        let rawValue, size;
        if (d.format === "utf8") {
          if (d !== flat.at(-1)) throw new MovesenseError("unsupported");
          size = p - cursor;
          if (!size || input[p - 1] !== 0) throw new MovesenseError("format");
          rawValue = text(input.subarray(cursor, p - 1));
          if (rawValue.includes("\0")) throw new MovesenseError("format");
        } else {
          size = widths[d.format];
          if (cursor + size > p) throw new MovesenseError("format");
          rawValue = readValue(view, cursor, d.format);
        }
        fields.push({
          descriptor: d,
          kind: "value",
          offset: cursor - start,
          byteLength: size,
          rawValue,
          ...interpreted(rawValue, d)
        });
        cursor += size;
      }
      if (cursor !== p || arrays !== 0) throw new MovesenseError("format");
      yield { kind: "data", data: { id, status: "decoded", fields }, raw };
    }
  }
}

// src/integrations/movesense/heatshrink.ts
function decodeMovesenseHeatshrink(input, options) {
  const windowBits = movesenseInteger(options.windowBits, 4, 15);
  const lookaheadBits = movesenseInteger(
    options.lookaheadBits,
    3,
    windowBits - 1
  );
  const limit = movesenseInteger(options.maxOutputBytes, 8, 256 * 1024 ** 2);
  movesenseBytes(
    input,
    movesenseInteger(
      options.maxInputBytes ?? 16 * 1024 ** 2,
      1,
      256 * 1024 ** 2
    )
  );
  const expected = options.expectedOutputBytes;
  if (expected !== void 0) movesenseInteger(expected, 8, limit);
  const history = new Uint8Array(2 ** windowBits), mask = history.length - 1;
  let output = new Uint8Array(Math.min(4096, limit)), length = 0, bit = 0;
  const bits = (n) => {
    let value = 0;
    for (let i = 0; i < n; i++, bit++)
      value = value * 2 + (input[bit >> 3] >> 7 - (bit & 7) & 1);
    return value;
  };
  const emit = (value) => {
    if (length >= limit || expected !== void 0 && length >= expected)
      throw new MovesenseError("capacity");
    if (length === output.length) {
      const next = new Uint8Array(Math.min(limit, output.length * 2));
      next.set(output);
      output = next;
    }
    output[length] = value;
    history[length & mask] = value;
    length++;
  };
  const total = input.length * 8;
  while (bit < total) {
    if (options.signal?.aborted) throw new MovesenseError("aborted");
    const remaining = total - bit;
    if (remaining <= 7) {
      if (bits(remaining) !== 0) throw new MovesenseError("format");
      break;
    }
    const literal = bits(1), countBits = literal ? 8 : windowBits + lookaheadBits;
    if (total - bit < countBits) throw new MovesenseError("format");
    if (literal) emit(bits(8));
    else {
      const distance = bits(windowBits) + 1, count2 = bits(lookaheadBits) + 1;
      if (count2 > limit - length || expected !== void 0 && count2 > expected - length)
        throw new MovesenseError("capacity");
      for (let i = 0; i < count2; i++) emit(history[length - distance & mask]);
    }
  }
  if (expected !== void 0 && expected !== length)
    throw new MovesenseError("integrity");
  const magic = new TextDecoder().decode(output.subarray(0, 8));
  if (magic !== "SBEM0103" && magic !== "SBEM0112")
    throw new MovesenseError("unsupported");
  return output.slice(0, length);
}
export {
  MovesenseError,
  connectMovesense,
  decodeMovesenseHeatshrink,
  decodeMovesenseHello,
  decodeMovesenseValue,
  movesenseBytes,
  movesenseDevice,
  movesenseInteger,
  movesensePath,
  movesenseReadingToSignalBlock,
  movesenseResource,
  movesenseResources,
  movesenseStream,
  movesenseStreams,
  movesenseUuids,
  openMovesenseBle,
  readMovesenseLog
};
