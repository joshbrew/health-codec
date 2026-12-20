// src/integrations/bertec/types.ts
var BertecError = class extends Error {
  constructor(code, nativeStatus) {
    super(`Bertec: ${code}`);
    this.code = code;
    this.nativeStatus = nativeStatus;
    this.name = "BertecError";
  }
  code;
  nativeStatus;
};
var bertecProfile = "bertec-2.57-le-pack8";

// src/integrations/bertec/codec.ts
var bertecLayout = Object.freeze({
  profile: bertecProfile,
  deviceInfoBytes: 616,
  frameHeaderBytes: 8,
  deviceDataBytes: 168,
  channelDataBytes: 132,
  additionalOffset: 136,
  maxChannels: 32,
  maxDevices: 32
});
function bertecInteger(value, min = 0, max = 2147483647) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new BertecError("input");
  return value;
}
var bytes = (input, size) => {
  if (!(input instanceof Uint8Array) || input.byteLength !== size)
    throw new BertecError("format");
  return input.slice();
};
var profile = (value) => {
  if (value !== bertecProfile) throw new BertecError("unsupported");
};
function decodeBertecDeviceInfo(input, options) {
  profile(options.profile);
  bertecInteger(options.index, 0, 31);
  const raw = bytes(input, 616), v = new DataView(raw.buffer), count = v.getInt32(76, true);
  if (count < 1 || count > 32 || raw[80] > 1 || raw[81] > 1)
    throw new BertecError("format");
  const text = (at, size) => {
    const data = raw.subarray(at, at + size), end = data.indexOf(0);
    return new TextDecoder().decode(end < 0 ? data : data.subarray(0, end));
  };
  return {
    index: options.index,
    firmwareVersion: v.getUint16(0, true),
    protocolMajor: raw[2],
    protocolMinor: raw[3],
    status: v.getInt32(4, true),
    nativeSamplingHz: v.getUint16(8, true),
    hardwareId: v.getUint16(10, true),
    serial: text(12, 32),
    model: text(44, 32),
    channelCount: count,
    has64BitTimestamp: !!raw[80],
    hasAuxSyncPins: !!raw[81],
    dimensionWidthMm: v.getFloat32(84, true),
    dimensionHeightMm: v.getFloat32(88, true),
    offsetXM: v.getFloat32(92, true),
    offsetYM: v.getFloat32(96, true),
    offsetZM: v.getFloat32(100, true),
    channelNames: Array.from(
      { length: count },
      (_, i) => text(104 + i * 16, 16)
    ),
    raw
  };
}
function decodeBertecFrames(input, metadata) {
  profile(metadata.profile);
  if (metadata.libraryVersion !== 599) throw new BertecError("unsupported");
  const n = metadata.devices.length;
  bertecInteger(n, 1, 32);
  const stride = 8 + 168 * n;
  if (!(input instanceof Uint8Array) || !input.length || input.length % stride || input.length / stride > 256)
    throw new BertecError("format");
  const raw = input.slice(), v = new DataView(raw.buffer), rows = raw.length / stride;
  const devices = metadata.devices.map((info, index) => {
    if (info.index !== index || info.channelCount < 1 || info.channelCount > 32 || info.channelNames.length !== info.channelCount)
      throw new BertecError("format");
    return {
      info,
      rows,
      channels: Array.from({ length: info.channelCount }, (_, i) => ({
        index: i,
        name: info.channelNames[i],
        values: new Float32Array(rows),
        finite: new Uint8Array(rows)
      })),
      timestamps: new BigUint64Array(rows),
      eventCounters: new BigUint64Array(rows),
      frameCounters: new BigUint64Array(rows),
      auxData: new Uint8Array(rows),
      syncData: new Uint8Array(rows)
    };
  });
  for (let row = 0; row < rows; row++) {
    const base = row * stride;
    if (v.getInt32(base, true) !== n) throw new BertecError("format");
    devices.forEach((d, i) => {
      const at = base + 8 + i * 168;
      if (v.getInt32(at, true) !== d.info.channelCount)
        throw new BertecError("format");
      d.channels.forEach((c, j) => {
        c.values[row] = v.getFloat32(at + 4 + j * 4, true);
        c.finite[row] = Number.isFinite(c.values[row]) ? 1 : 0;
      });
      const add = at + 136;
      d.timestamps[row] = v.getBigUint64(add, true);
      d.eventCounters[row] = v.getBigUint64(add + 8, true);
      d.frameCounters[row] = v.getBigUint64(add + 16, true);
      d.auxData[row] = raw[add + 24];
      d.syncData[row] = raw[add + 25];
    });
  }
  return { kind: "samples", rows, devices, raw };
}
function validateBertecMetadata(value, serialNumbers) {
  if (!value || value.profile !== bertecProfile || value.libraryVersion !== 599 || !Array.isArray(value.devices) || !value.devices.length || value.devices.length > 32 || !Array.isArray(serialNumbers) || serialNumbers.length !== value.devices.length || new Set(serialNumbers).size !== serialNumbers.length)
    throw new BertecError("ownership");
  const owned = structuredClone(value), serials = /* @__PURE__ */ new Set();
  const devices = owned.devices.map((d, i) => {
    const decoded = decodeBertecDeviceInfo(d.raw, {
      profile: bertecProfile,
      index: i
    });
    if (decoded.serial !== d.serial || decoded.channelCount !== d.channelCount || decoded.index !== d.index || !serialNumbers.includes(d.serial) || serials.has(d.serial))
      throw new BertecError("ownership");
    serials.add(d.serial);
    if (decoded.status !== 0) throw new BertecError("device", decoded.status);
    return decoded;
  });
  if (!owned.control || owned.control.size !== 24 || !owned.settings || !["host-owned", "defined-fields-zero-padding"].includes(
    owned.memorySnapshot
  ))
    throw new BertecError("format");
  for (const key of [
    "syncPinMode",
    "auxPinMode",
    "internalClockSource",
    "deviceFilterBitmask"
  ])
    if (!Number.isInteger(owned.control[key]) || owned.control[key] < (key === "deviceFilterBitmask" ? 0 : -2147483648) || owned.control[key] > (key === "deviceFilterBitmask" ? 4294967295 : 2147483647))
      throw new BertecError("format");
  if (!Number.isFinite(owned.control.internalClockFrequency))
    throw new BertecError("format");
  for (const key of [
    "averaging",
    "lowpassFiltering",
    "autozeroEnabled",
    "computedChannelsFlags",
    "maxBufferedFrames"
  ]) {
    const n = owned.settings[key];
    if (!Number.isInteger(n) || n < 0 || n > 2147483647)
      throw new BertecError("format");
  }
  return { ...owned, devices };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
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

// src/integrations/bertec/device.ts
function bertecSourceDevice(mapping, input) {
  if (!mapping || typeof mapping !== "object" || !Object.keys(mapping).length || typeof input?.connect !== "function" || !Array.isArray(input.serialNumbers) || !input.serialNumbers.length || input.serialNumbers.length > 32 || new Set(input.serialNumbers).size !== input.serialNumbers.length || input.serialNumbers.some(
    (s) => typeof s !== "string" || !s.length || s.length > 31 || /[\x00-\x1f]/.test(s)
  ))
    throw new BertecError("input");
  const source = createSource(input.source), serialNumbers = [...input.serialNumbers], selected = structuredClone(mapping), metadata = /* @__PURE__ */ new WeakMap();
  for (const [key, value] of Object.entries(selected)) {
    if (!["force", "torque", "activity", "events", "profile"].includes(key))
      throw new BertecError("input");
    if (key === "force" || key === "torque") {
      if (!Array.isArray(value) || !value.length || value.length > 128)
        throw new BertecError("input");
      const seen = /* @__PURE__ */ new Set();
      for (const b of value) {
        bertecInteger(b.channel, 0, 31);
        if (!serialNumbers.includes(b.serial) || typeof b.unit !== "string" || !b.unit.length || b.unit.length > 64 || b.axis !== void 0 && (typeof b.axis !== "string" || b.axis.length > 64))
          throw new BertecError("input");
        const id = `${b.serial}:${b.channel}`;
        if (seen.has(id)) throw new BertecError("input");
        seen.add(id);
      }
    } else if (value !== true) throw new BertecError("input");
  }
  let seq = 0;
  const routes = Object.fromEntries(
    Object.entries(selected).map(([key, value]) => [
      key,
      {
        read: async (c) => {
          if (key === "profile")
            return {
              source,
              receivedTimeMs: Date.now(),
              sequence: seq++,
              packet: {
                kind: "profile",
                metadata: structuredClone(metadata.get(c))
              }
            };
          const r = await c.read();
          if (r && Object.entries(source).some(
            ([key2, value2]) => r.source[key2] !== value2
          ))
            throw new BertecError("ownership");
          return r;
        },
        select: (r) => {
          if (key === "profile")
            return r.packet.kind === "profile" ? r.packet.metadata : void 0;
          if (r.packet.kind !== "samples") return;
          const batch = r.packet;
          if (key === "activity") return batch;
          if (key === "events")
            return {
              data: {
                events: batch.devices.flatMap(
                  (d) => Array.from({ length: d.rows }, (_, i) => ({
                    clock: {
                      kind: "device",
                      value: d.timestamps[i],
                      unit: "native-tick",
                      clockId: `${source.connectionId}:${d.info.serial}:${d.info.has64BitTimestamp ? "hardware" : "sdk"}-timestamp`
                    },
                    code: {
                      system: "bertec/pin-status",
                      value: `${d.auxData[i]}:${d.syncData[i]}`
                    },
                    channel: d.info.serial
                  }))
                )
              },
              raw: [r],
              done: false
            };
          const bindings = value;
          return {
            rows: batch.rows,
            channels: bindings.map((b) => {
              const d = batch.devices.find((d2) => d2.info.serial === b.serial);
              if (!d || !d.channels[b.channel]) throw new BertecError("format");
              const c = d.channels[b.channel];
              return {
                serial: b.serial,
                channel: b.channel,
                nativeName: c.name,
                unit: b.unit,
                axis: b.axis,
                values: c.values,
                finite: c.finite,
                timestamps: d.timestamps,
                frameCounters: d.frameCounters,
                hardwareTimestamp: d.info.has64BitTimestamp
              };
            })
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "bertec:device257",
    transport: source.transport,
    routes,
    connect: (_input, signal) => input.connect(signal),
    validate: async (c) => {
      const checked = validateBertecMetadata(c.metadata(), serialNumbers);
      metadata.set(c, checked);
      for (const key of ["force", "torque"])
        for (const b of selected[key] ?? []) {
          const device = checked.devices.find((d) => d.serial === b.serial);
          if (b.channel >= device.channelCount) throw new BertecError("input");
        }
    }
  });
}
export {
  BertecError,
  bertecInteger,
  bertecLayout,
  bertecProfile,
  bertecSourceDevice,
  decodeBertecDeviceInfo,
  decodeBertecFrames,
  validateBertecMetadata
};
