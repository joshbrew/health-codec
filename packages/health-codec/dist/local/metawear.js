// src/integrations/metawear/types.ts
var MetaWearError = class extends Error {
  constructor(code) {
    super(`MetaWear: ${code}`);
    this.code = code;
    this.name = "MetaWearError";
  }
  code;
};

// src/integrations/metawear/codec.ts
var metaWearProtocol = Object.freeze({
  service: "326a9000-85cb-9195-d9dd-464cfbbae75a",
  command: "326a9001-85cb-9195-d9dd-464cfbbae75a",
  response: "326a9006-85cb-9195-d9dd-464cfbbae75a",
  maxWriteBytes: 20,
  maxNotifyBytes: 20
});
var metaWearDiscovery = Object.freeze([
  1,
  2,
  3,
  4,
  5,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  15,
  17,
  18,
  19,
  20,
  21,
  22,
  25,
  254
]);
var metaWearFusionOutputs = Object.freeze([
  "correctedAccelerometer",
  "correctedGyroscope",
  "correctedMagnetometer",
  "quaternion",
  "euler",
  "gravity",
  "linearAcceleration"
]);
function metaWearInteger(n, min = 0, max = 255) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new MetaWearError("input");
  return n;
}
function encodeMetaWearRegister(module, register, data = new Uint8Array()) {
  metaWearInteger(module, 1);
  metaWearInteger(register);
  if (!(data instanceof Uint8Array) || data.length > 18)
    throw new MetaWearError("input");
  return Uint8Array.of(module, register, ...data);
}
function checkContext(c) {
  if (!c || typeof c !== "object") throw new MetaWearError("input");
  if (c.accelerometer && (![1, 4].includes(c.accelerometer.implementation) || ![2, 4, 8, 16].includes(c.accelerometer.rangeG)))
    throw new MetaWearError("input");
  if (c.gyroscope && (![0, 1].includes(c.gyroscope.implementation) || ![125, 250, 500, 1e3, 2e3].includes(c.gyroscope.rangeDps)))
    throw new MetaWearError("input");
  if (c.magnetometer && (c.magnetometer.implementation !== 0 || !Number.isInteger(c.magnetometer.revision) || c.magnetometer.revision < 0 || c.magnetometer.revision > 255))
    throw new MetaWearError("input");
  if (c.temperatureDrivers && (!Array.isArray(c.temperatureDrivers) || c.temperatureDrivers.length > 16 || c.temperatureDrivers.some(
    (n) => !Number.isInteger(n) || n < 0 || n > 255
  )))
    throw new MetaWearError("input");
}
function decodeMetaWearPacket(input, context = {}) {
  checkContext(context);
  if (!(input instanceof Uint8Array) || input.length < 2 || input.length > 20)
    throw new MetaWearError("format");
  const raw = input.slice(), module = raw[0], register = raw[1], base = { module, register, raw }, payload = raw.subarray(2), v = new DataView(raw.buffer);
  const exact = (n) => {
    if (payload.length !== n) throw new MetaWearError("format");
  };
  if (register === 128) {
    if (payload.length === 1) throw new MetaWearError("format");
    return {
      kind: "module",
      module,
      register,
      present: payload.length > 0,
      implementation: payload[0],
      revision: payload[1],
      extra: payload.subarray(2),
      raw
    };
  }
  let sensor, scale = 1, packed = false;
  if (module === 3 && context.accelerometer) {
    const c = context.accelerometer, p = c.implementation === 1 ? 28 : 5;
    if (register === 4 || register === p) {
      sensor = "accelerometer";
      scale = 32768 / c.rangeG;
      packed = register === p;
    }
  }
  if (module === 19 && context.gyroscope) {
    const c = context.gyroscope, p = c.implementation === 0 ? 7 : 5, d = c.implementation === 0 ? 5 : 4;
    if (register === d || register === p) {
      sensor = "gyroscope";
      scale = 16.4 * 2e3 / c.rangeDps;
      packed = register === p;
    }
  }
  if (module === 21 && context.magnetometer && (register === 5 || register === 9 && context.magnetometer.revision >= 1)) {
    sensor = "magnetometer";
    scale = 16;
    packed = register === 9;
  }
  if (sensor) {
    exact(packed ? 18 : 6);
    const counts = new Int16Array(payload.length / 2), values = new Float64Array(counts.length);
    for (let i = 0; i < counts.length; i++) {
      counts[i] = v.getInt16(2 + i * 2, true);
      values[i] = counts[i] / scale;
    }
    return {
      ...base,
      kind: "vector",
      sensor,
      axes: ["x", "y", "z"],
      counts,
      values,
      rows: packed ? 3 : 1,
      unit: sensor === "accelerometer" ? "g" : sensor === "gyroscope" ? "deg/s" : "uT",
      countsPerUnit: scale
    };
  }
  if (module === 25 && register >= 4 && register <= 10) {
    const output = metaWearFusionOutputs[register - 4], corrected = register <= 6, count = register === 7 || register === 8 ? 4 : 3;
    exact(count * 4 + (corrected ? 1 : 0));
    const values = new Float32Array(count), finite = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      values[i] = v.getFloat32(2 + i * 4, true);
      finite[i] = Number.isFinite(values[i]) ? 1 : 0;
    }
    return {
      kind: "fusion",
      module,
      register,
      output,
      values,
      finite,
      fields: register === 7 ? ["w", "x", "y", "z"] : register === 8 ? ["heading", "pitch", "roll", "yaw"] : ["x", "y", "z"],
      unit: register === 4 ? "mg" : register === 5 ? "deg/s" : register === 6 ? "uT" : register === 7 ? "unitless" : register === 8 ? "deg" : "m/s2",
      accuracy: corrected ? payload[12] : void 0,
      raw
    };
  }
  if (module === 25 && register === 139) {
    exact(3);
    return {
      kind: "calibration",
      module,
      register,
      accelerometer: payload[0],
      gyroscope: payload[1],
      magnetometer: payload[2],
      raw
    };
  }
  if (module === 4 && register === 129) {
    exact(3);
    const nativeValue = v.getInt16(3, true);
    return {
      ...base,
      kind: "scalar",
      sensor: "temperature",
      channel: payload[0],
      driver: context.temperatureDrivers?.[payload[0]],
      nativeValue,
      value: nativeValue / 8,
      unit: "degC"
    };
  }
  if (module === 18 && (register === 1 || register === 2)) {
    exact(4);
    const nativeValue = register === 1 ? v.getUint32(2, true) : v.getInt32(2, true);
    return {
      ...base,
      kind: "scalar",
      sensor: register === 1 ? "pressure" : "altitude",
      nativeValue,
      value: nativeValue / 256,
      unit: register === 1 ? "Pa" : "m"
    };
  }
  if (module === 20 && register === 3) {
    exact(4);
    const nativeValue = v.getUint32(2, true);
    return {
      ...base,
      kind: "scalar",
      sensor: "illuminance",
      nativeValue,
      value: nativeValue / 1e3,
      unit: "lx"
    };
  }
  if (module === 17 && register === 140) {
    exact(3);
    return {
      kind: "battery",
      module,
      register,
      percent: payload[0],
      millivolts: v.getUint16(3, true),
      raw
    };
  }
  if (module === 1 && register === 1) {
    exact(1);
    return { kind: "switch", module, register, value: payload[0], raw };
  }
  if (module === 11 && register === 132) {
    exact(5);
    return {
      kind: "log-clock",
      module,
      register,
      tick: v.getUint32(2, true),
      resetUid: payload[4],
      raw
    };
  }
  if (module === 11 && register === 7) {
    if (payload.length !== 9 && payload.length !== 18)
      throw new MetaWearError("format");
    const entries = [];
    for (let p = 2; p < raw.length; p += 9)
      entries.push({
        loggerId: raw[p] & 31,
        resetUid: raw[p] >>> 5,
        tick: v.getUint32(p + 1, true),
        data: raw.subarray(p + 5, p + 9)
      });
    return { kind: "logs", module, register, entries, raw };
  }
  return { ...base, kind: "register", payload };
}

// src/integrations/metawear/plan.ts
function snapshotMetaWearAcquisition(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(
    (k) => ![
      "accelerometer",
      "gyroscope",
      "magnetometer",
      "fusion",
      "switch"
    ].includes(k)
  ))
    throw new MetaWearError("input");
  let a;
  try {
    a = structuredClone(input);
  } catch {
    throw new MetaWearError("input");
  }
  for (const key of [
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "fusion"
  ]) {
    const value = a[key];
    if (value === void 0) continue;
    const allowed = key === "fusion" ? ["mode", "outputs", "rangeG", "rangeDps"] : key === "accelerometer" ? ["rateHz", "rangeG", "packed"] : key === "gyroscope" ? ["rateHz", "rangeDps", "packed"] : ["rateHz", "packed"];
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((k) => !allowed.includes(k)))
      throw new MetaWearError("input");
    if (key !== "fusion" && "packed" in value && typeof value.packed !== "boolean")
      throw new MetaWearError("input");
  }
  if (a.switch !== void 0 && a.switch !== true)
    throw new MetaWearError("input");
  if (a.accelerometer && (![12.5, 25, 50, 100, 200, 400, 800, 1600].includes(
    a.accelerometer.rateHz
  ) || ![2, 4, 8, 16].includes(a.accelerometer.rangeG)))
    throw new MetaWearError("input");
  if (a.gyroscope && (![25, 50, 100, 200, 400, 800, 1600, 3200].includes(a.gyroscope.rateHz) || ![125, 250, 500, 1e3, 2e3].includes(a.gyroscope.rangeDps)))
    throw new MetaWearError("input");
  if (a.magnetometer && ![2, 6, 8, 10, 15, 20, 25, 30].includes(a.magnetometer.rateHz))
    throw new MetaWearError("input");
  if (a.fusion) {
    const f = a.fusion;
    if (a.accelerometer || a.gyroscope || a.magnetometer || !["ndof", "imu-plus", "compass", "m4g"].includes(f.mode) || ![2, 4, 8, 16].includes(f.rangeG) || ![125, 250, 500, 1e3, 2e3].includes(f.rangeDps) || !Array.isArray(f.outputs) || !f.outputs.length || f.outputs.length > 7 || new Set(f.outputs).size !== f.outputs.length || f.outputs.some((o) => !metaWearFusionOutputs.includes(o)))
      throw new MetaWearError("input");
  }
  return a;
}
function createMetaWearPlan(acquisition, modules) {
  const a = snapshotMetaWearAcquisition(acquisition), configure = [], start = [], stop = [], verify = [], context = {};
  const byId = new Map(modules.map((m) => [m.module, m]));
  const require2 = (id, implementations) => {
    const m = byId.get(id);
    if (!m?.present || !implementations.includes(m.implementation))
      throw new MetaWearError("unsupported");
    return m;
  };
  const write = (id, reg, data) => {
    configure.push(encodeMetaWearRegister(id, reg, Uint8Array.from(data)));
    verify.push({ module: id, register: reg, payload: Uint8Array.from(data) });
  };
  const sensor = (id, reg, packedReg, packed, notify = true, packedAvailable = true) => {
    configure.push(encodeMetaWearRegister(id, reg, Uint8Array.of(0)));
    if (packedAvailable)
      configure.push(encodeMetaWearRegister(id, packedReg, Uint8Array.of(0)));
    if (notify)
      start.push(encodeMetaWearRegister(id, packed ? packedReg : reg, Uint8Array.of(1)));
    start.push(
      encodeMetaWearRegister(id, 2, Uint8Array.of(1, 0)),
      encodeMetaWearRegister(id, 1, Uint8Array.of(1))
    );
    stop.push(
      encodeMetaWearRegister(id, 1, Uint8Array.of(0)),
      encodeMetaWearRegister(id, 2, Uint8Array.of(0, 1))
    );
    if (notify)
      stop.push(encodeMetaWearRegister(id, packed ? packedReg : reg, Uint8Array.of(0)));
  };
  const acc = (rate, range, packed = false, notify = true) => {
    const m = require2(3, [1, 4]), implementation = m.implementation;
    if (packed && implementation === 1 && m.revision < 1)
      throw new MetaWearError("unsupported");
    configure.push(
      encodeMetaWearRegister(3, 1, Uint8Array.of(0)),
      encodeMetaWearRegister(3, 2, Uint8Array.of(0, 1))
    );
    write(3, 3, [
      (implementation === 1 ? 32 : 160) + [12.5, 25, 50, 100, 200, 400, 800, 1600].indexOf(rate) + 5,
      implementation === 1 ? { 2: 3, 4: 5, 8: 8, 16: 12 }[range] : [2, 4, 8, 16].indexOf(range)
    ]);
    context.accelerometer = { implementation, rangeG: range };
    sensor(
      3,
      4,
      implementation === 1 ? 28 : 5,
      packed,
      notify,
      implementation === 4 || m.revision >= 1
    );
  };
  const gyro = (rate, range, packed = false, notify = true) => {
    const m = require2(19, [0, 1]), implementation = m.implementation;
    if (packed && implementation === 0 && m.revision < 1)
      throw new MetaWearError("unsupported");
    configure.push(
      encodeMetaWearRegister(19, 1, Uint8Array.of(0)),
      encodeMetaWearRegister(19, 2, Uint8Array.of(0, 1))
    );
    write(19, 3, [
      38 + [25, 50, 100, 200, 400, 800, 1600, 3200].indexOf(rate),
      [2e3, 1e3, 500, 250, 125].indexOf(range)
    ]);
    context.gyroscope = { implementation, rangeDps: range };
    sensor(
      19,
      implementation === 0 ? 5 : 4,
      implementation === 0 ? 7 : 5,
      packed,
      notify,
      implementation === 1 || m.revision >= 1
    );
  };
  const mag = (rate, packed = false, notify = true) => {
    const m = require2(21, [0]);
    if (packed && m.revision < 1) throw new MetaWearError("unsupported");
    configure.push(
      encodeMetaWearRegister(21, 1, Uint8Array.of(0)),
      encodeMetaWearRegister(21, 2, Uint8Array.of(0, 1))
    );
    write(21, 4, [4, 14]);
    write(21, 3, [[10, 2, 6, 8, 15, 20, 25, 30].indexOf(rate)]);
    context.magnetometer = { implementation: 0, revision: m.revision };
    sensor(21, 5, 9, packed, notify, m.revision >= 1);
  };
  const temperature = byId.get(4);
  if (temperature?.present && temperature.implementation === 1)
    context.temperatureDrivers = [...temperature.extra];
  if ((a.accelerometer || a.gyroscope || a.magnetometer) && byId.get(25)?.present)
    configure.push(
      encodeMetaWearRegister(25, 1, Uint8Array.of(0)),
      encodeMetaWearRegister(25, 3, Uint8Array.of(0, 127))
    );
  if (a.accelerometer)
    acc(
      a.accelerometer.rateHz,
      a.accelerometer.rangeG,
      !!a.accelerometer.packed
    );
  if (a.gyroscope)
    gyro(a.gyroscope.rateHz, a.gyroscope.rangeDps, !!a.gyroscope.packed);
  if (a.magnetometer) mag(a.magnetometer.rateHz, !!a.magnetometer.packed);
  if (a.switch) {
    require2(1, [0]);
    start.push(encodeMetaWearRegister(1, 1, Uint8Array.of(1)));
    stop.push(encodeMetaWearRegister(1, 1, Uint8Array.of(0)));
  }
  if (a.fusion) {
    require2(25, [0]);
    const f = a.fusion, mode = ["ndof", "imu-plus", "compass", "m4g"].indexOf(f.mode) + 1;
    configure.unshift(
      encodeMetaWearRegister(25, 1, Uint8Array.of(0)),
      encodeMetaWearRegister(25, 3, Uint8Array.of(0, 127))
    );
    write(25, 2, [
      mode,
      [2, 4, 8, 16].indexOf(f.rangeG) | [2e3, 1e3, 500, 250, 125].indexOf(f.rangeDps) + 1 << 4
    ]);
    acc(
      f.mode === "compass" ? 25 : f.mode === "m4g" ? 50 : 100,
      f.rangeG,
      false,
      false
    );
    if (mode <= 2) gyro(100, f.rangeDps, false, false);
    if (mode !== 2) mag(25, false, false);
    let mask = 0;
    for (let r = 4; r <= 10; r++)
      configure.push(encodeMetaWearRegister(25, r, Uint8Array.of(0)));
    for (const output of f.outputs) {
      const i = metaWearFusionOutputs.indexOf(output);
      mask |= 1 << i;
      start.push(encodeMetaWearRegister(25, i + 4, Uint8Array.of(1)));
    }
    start.push(
      encodeMetaWearRegister(25, 3, Uint8Array.of(mask, 0)),
      encodeMetaWearRegister(25, 1, Uint8Array.of(1))
    );
    stop.unshift(
      encodeMetaWearRegister(25, 1, Uint8Array.of(0)),
      encodeMetaWearRegister(25, 3, Uint8Array.of(0, 127)),
      ...f.outputs.map(
        (o) => encodeMetaWearRegister(25, metaWearFusionOutputs.indexOf(o) + 4, Uint8Array.of(0))
      )
    );
  }
  return { configure, start, stop, verify, context };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/metawear/client.ts
import { openCommandGatt } from "./command-gatt.js";
var owners = /* @__PURE__ */ new WeakSet();
function requestMetaWearDevice(bluetooth) {
  const api = bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!api) throw new MetaWearError("unsupported");
  return api.requestDevice({
    filters: [{ services: [metaWearProtocol.service] }],
    optionalServices: [
      metaWearProtocol.service,
      "0000180a-0000-1000-8000-00805f9b34fb"
    ]
  });
}
function createMetaWear(input) {
  if (!input || input.profile !== "metawear-1" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId.length || input.expectedDeviceId.length > 256 || [input.openLink, input.device].filter(Boolean).length !== 1 || input.openLink && typeof input.openLink !== "function")
    throw new MetaWearError("input");
  const options = {
    ...input,
    source: createSource(input.source),
    acquisition: snapshotMetaWearAcquisition(input.acquisition)
  }, timeout = metaWearInteger(options.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = metaWearInteger(options.closeTimeoutMs ?? 2e3, 1, 3e4), capacity = metaWearInteger(options.maxQueuedPackets ?? 128, 1, 4096), life = new AbortController();
  if (options.source.deviceId !== options.expectedDeviceId)
    throw new MetaWearError("ownership");
  const ring = new Array(capacity), pending = /* @__PURE__ */ new Set();
  let link, claimed = false, closed = false, initialized = false, commandBusy = false, readerBusy = false, started = false, manualWrites = false, sequence = 0, receivedPackets = 0, unsolicitedReads = 0, head = 0, size = 0, context = {}, modules = [], plan, failure, closing;
  let waiter;
  let request;
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new MetaWearError("closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const limit = (p) => new Promise((resolve, reject) => {
    const fail = (e) => {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort2);
      reject(e);
    };
    const abort2 = () => fail(failure ?? new MetaWearError("closed"));
    const timer = setTimeout(() => {
      const e = new MetaWearError("deadline");
      fail(e);
      void close(e);
    }, timeout);
    life.signal.addEventListener("abort", abort2, { once: true });
    p.then((v) => {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort2);
      resolve(v);
    }, fail);
    if (life.signal.aborted) abort2();
  });
  const receive = (raw) => {
    if (closed) return;
    try {
      const reading = {
        source: options.source,
        sequence: sequence++,
        receivedTimeMs: Date.now(),
        clock: { kind: "unspecified" },
        packet: decodeMetaWearPacket(raw, context)
      };
      receivedPackets++;
      const p = reading.packet;
      if (request && p.module === request.module && p.register === request.register && (request.id === void 0 || p.raw[2] === request.id)) {
        const r = request;
        request = void 0;
        r.resolve(reading);
        return;
      }
      if (p.register & 128) unsolicitedReads++;
      if (waiter) {
        const w = waiter;
        waiter = void 0;
        w.resolve(reading);
        return;
      }
      if (size === capacity) throw new MetaWearError("capacity");
      ring[(head + size) % capacity] = reading;
      size++;
    } catch (e) {
      void close(e instanceof MetaWearError ? e : new MetaWearError("format"));
    }
  };
  const send = async (bytes) => {
    check();
    await limit(
      track(
        Promise.resolve().then(() => {
          check();
          return link.write(bytes);
        })
      )
    );
    check();
  };
  const transact = async (module, register, data = new Uint8Array()) => {
    check();
    const bytes = encodeMetaWearRegister(module, register, data);
    if (request) throw new MetaWearError("busy");
    let resolve, reject;
    const reply = new Promise((a, b) => {
      resolve = a;
      reject = b;
    });
    request = {
      module,
      register,
      id: module === 4 && (register & 63) === 1 ? data[0] : void 0,
      resolve,
      reject
    };
    void reply.catch(() => {
    });
    try {
      await send(bytes);
      return await limit(reply);
    } finally {
      if (request?.resolve === resolve) request = void 0;
    }
  };
  const serialized = async (work) => {
    await ready;
    check();
    if (commandBusy) throw new MetaWearError("busy");
    commandBusy = true;
    try {
      return await work();
    } catch (e) {
      if (e instanceof MetaWearError && ["input", "busy", "unsupported"].includes(e.code))
        throw e;
      const f = e instanceof MetaWearError ? e : new MetaWearError("transport");
      void close(f);
      throw f;
    } finally {
      commandBusy = false;
    }
  };
  async function close(error) {
    if (closing) return closing;
    closed = true;
    failure = error ?? failure;
    options.signal?.removeEventListener("abort", abort);
    waiter?.reject(failure ?? new MetaWearError("closed"));
    waiter = void 0;
    request?.reject(failure ?? new MetaWearError("closed"));
    request = void 0;
    ring.fill(void 0);
    size = 0;
    closing = (async () => {
      let finished = false, forced = false, timedOut = false, stop = started || manualWrites ? "unknown" : "not-started", pendingOperations = 0;
      const cleanup = (async () => {
        try {
          await Promise.allSettled([...pending]);
          if (link && claimed && !link.closed && started && plan) {
            for (const bytes of plan.stop) await link.write(bytes);
            stop = "unacknowledged";
          }
        } catch {
          forced = true;
        } finally {
          life.abort();
          if (link && claimed) {
            try {
              const r = await link.close();
              forced ||= !!r?.forced || !link.closed;
            } catch {
              forced = true;
            }
          }
          if (link && claimed && !forced && !pending.size) owners.delete(link);
          finished = true;
        }
      })();
      let timer;
      await Promise.race([
        cleanup,
        new Promise((resolve) => {
          timer = setTimeout(resolve, closeTimeout);
        })
      ]);
      clearTimeout(timer);
      if (!finished) {
        timedOut = true;
        pendingOperations = pending.size;
        life.abort();
        if (link && claimed)
          void Promise.resolve().then(() => link.close()).catch(() => {
          });
      }
      return { forced: forced || timedOut, pendingOperations, stop };
    })();
    return closing;
  }
  const abort = () => {
    void close(new MetaWearError("aborted"));
  };
  options.signal?.addEventListener("abort", abort, { once: true });
  const ready = Promise.resolve().then(async () => {
    if (options.signal?.aborted) throw new MetaWearError("aborted");
    check();
    const opening = track(
      Promise.resolve().then(
        () => options.openLink ? options.openLink(
          life.signal,
          (e) => void close(
            e instanceof MetaWearError ? e : new MetaWearError("transport")
          )
        ) : openCommandGatt(
          {
            ...options,
            protocol: metaWearProtocol,
            Error: MetaWearError
          },
          life.signal,
          (e) => void close(
            e instanceof MetaWearError ? e : new MetaWearError("transport")
          )
        )
      )
    );
    void opening.then(async (late) => {
      if (closed && !owners.has(late)) await late.close();
    }).catch(() => {
    });
    link = await limit(opening);
    check();
    if (!link || owners.has(link)) throw new MetaWearError("ownership");
    if (link.id !== options.expectedDeviceId || link.closed || !Number.isSafeInteger(link.maxWriteBytes) || link.maxWriteBytes < 20 || typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.close !== "function") {
      if (typeof link.close === "function")
        void Promise.resolve().then(() => link.close()).catch(() => {
        });
      throw new MetaWearError("ownership");
    }
    owners.add(link);
    claimed = true;
    if (link.ready) await limit(track(link.ready));
    check();
    await limit(track(Promise.resolve(link.subscribe(receive))));
    check();
    for (const module of metaWearDiscovery) {
      const r = await transact(module, 128);
      if (r.packet.kind !== "module") throw new MetaWearError("format");
      modules.push(r.packet);
    }
    plan = createMetaWearPlan(options.acquisition, modules);
    for (const bytes of plan.configure) await send(bytes);
    for (const expected of plan.verify) {
      const r = await transact(expected.module, expected.register | 128);
      const bytes = r.packet.raw.subarray(2);
      if (bytes.length !== expected.payload.length || bytes.some((v, i) => v !== expected.payload[i]))
        throw new MetaWearError("device");
    }
    context = plan.context;
    head = 0;
    size = 0;
    ring.fill(void 0);
    started = plan.start.length > 0;
    for (const bytes of plan.start) await send(bytes);
    initialized = true;
  }).catch(async (e) => {
    const f = e instanceof MetaWearError ? e : new MetaWearError("transport");
    void close(f);
    throw f;
  });
  void ready.catch(() => {
  });
  return {
    source: options.source,
    ready,
    get closed() {
      return closed;
    },
    async next() {
      await ready;
      check();
      if (readerBusy) throw new MetaWearError("busy");
      readerBusy = true;
      try {
        if (size) {
          const r = ring[head];
          ring[head] = void 0;
          head = (head + 1) % capacity;
          size--;
          return r;
        }
        return await limit(
          new Promise((resolve, reject) => {
            waiter = { resolve, reject };
          })
        );
      } finally {
        readerBusy = false;
      }
    },
    metadata() {
      check();
      if (!initialized) throw new MetaWearError("busy");
      return structuredClone({
        modules,
        context,
        acquisition: options.acquisition
      });
    },
    readRegister(module, register, data) {
      metaWearInteger(module, 1);
      metaWearInteger(register, 0, 63);
      const copy = encodeMetaWearRegister(
        module,
        register | 128,
        data
      ).subarray(2);
      return serialized(() => transact(module, register | 128, copy));
    },
    readTemperature(channel) {
      metaWearInteger(channel);
      return serialized(async () => {
        if (!context.temperatureDrivers || channel >= context.temperatureDrivers.length)
          throw new MetaWearError("unsupported");
        const r = await transact(4, 129, Uint8Array.of(channel));
        if (r.packet.kind !== "scalar" || r.packet.sensor !== "temperature")
          throw new MetaWearError("format");
        return r;
      });
    },
    readBattery() {
      return serialized(async () => {
        const settings = modules.find((m) => m.module === 17);
        if (!settings?.present || settings.revision < 3)
          throw new MetaWearError("unsupported");
        const r = await transact(17, 140);
        if (r.packet.kind !== "battery") throw new MetaWearError("format");
        return r;
      });
    },
    writeRegister(module, register, data) {
      const bytes = encodeMetaWearRegister(module, register, data);
      if (register & 192) throw new MetaWearError("input");
      return serialized(async () => {
        if (started) throw new MetaWearError("busy");
        context = { temperatureDrivers: context.temperatureDrivers };
        manualWrites = true;
        await send(bytes);
        return { outcome: "unacknowledged" };
      });
    },
    readIdentity(field) {
      const uuid = {
        firmware: "2a26",
        model: "2a24",
        hardware: "2a27",
        manufacturer: "2a29",
        serial: "2a25"
      }[field];
      if (typeof uuid !== "string") throw new MetaWearError("input");
      return serialized(async () => {
        if (!link.read) throw new MetaWearError("unsupported");
        const bytes = await limit(
          track(
            link.read(
              "0000180a-0000-1000-8000-00805f9b34fb",
              `0000${uuid}-0000-1000-8000-00805f9b34fb`
            )
          )
        );
        if (!(bytes instanceof Uint8Array) || bytes.length > 512)
          throw new MetaWearError("format");
        const copy = bytes.slice();
        return { bytes: copy, text: new TextDecoder().decode(copy) };
      });
    },
    stats: () => ({ receivedPackets, queuedPackets: size, unsolicitedReads }),
    close: () => close()
  };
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

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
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
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/metawear/device.ts
function metaWearDevice(mapping, input) {
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping) || !Object.keys(mapping).length)
    throw new MetaWearError("input");
  const options = {
    ...input,
    source: createSource(input.source),
    acquisition: snapshotMetaWearAcquisition(input.acquisition)
  }, selected = { ...mapping };
  for (const [key, value] of Object.entries(selected)) {
    if (![
      "accelerometer",
      "gyroscope",
      "magnetometer",
      "activity",
      "events",
      "temperature"
    ].includes(key) || (key === "temperature" ? !Number.isInteger(value) || Number(value) < 0 || Number(value) > 15 : value !== true))
      throw new MetaWearError("input");
    if (["accelerometer", "gyroscope", "magnetometer"].includes(key) && !options.acquisition[key])
      throw new MetaWearError("input");
    if (key === "activity" && !options.acquisition.fusion || key === "events" && !options.acquisition.switch)
      throw new MetaWearError("input");
  }
  const routes = Object.fromEntries(
    Object.entries(selected).map(([key, value]) => [
      key,
      {
        read: (c) => key === "temperature" ? c.readTemperature(Number(value)) : c.next(),
        select: (r) => {
          const p = r.packet;
          if (key === "events")
            return p.kind === "switch" ? {
              data: {
                events: [
                  {
                    clock: { kind: "utc-ms", timeMs: r.receivedTimeMs },
                    code: { system: "metawear/switch", value: p.value }
                  }
                ]
              },
              raw: [r],
              done: false
            } : void 0;
          if (key === "activity") return p.kind === "fusion" ? p : void 0;
          if (key === "temperature")
            return p.kind === "scalar" && p.sensor === "temperature" && p.channel === value ? p : void 0;
          return p.kind === "vector" && p.sensor === key ? p : void 0;
        }
      }
    ])
  );
  return pullDevice({
    id: "metawear:metawear-1",
    transport: options.source.transport,
    routes,
    connect: (_input, signal) => createMetaWear({ ...options, signal }),
    validate: (c) => {
      const metadata = c.metadata();
      if (selected.temperature !== void 0 && (!metadata.context.temperatureDrivers || selected.temperature >= metadata.context.temperatureDrivers.length))
        throw new MetaWearError("unsupported");
    }
  });
}
export {
  MetaWearError,
  createMetaWear,
  createMetaWearPlan,
  decodeMetaWearPacket,
  encodeMetaWearRegister,
  metaWearDevice,
  metaWearDiscovery,
  metaWearFusionOutputs,
  metaWearInteger,
  metaWearProtocol,
  requestMetaWearDevice,
  snapshotMetaWearAcquisition
};
