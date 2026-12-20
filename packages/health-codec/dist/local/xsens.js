// src/integrations/xsens/types.ts
var MvnError = class extends Error {
  constructor(code) {
    super(`MVN ${code}`);
    this.code = code;
    this.name = "MvnError";
  }
  code;
};
var mvnWireProfile = "mvn2019-cpp68";
var mvnMetrics = [
  "activity",
  "accelerometer",
  "gyroscope",
  "magnetometer",
  "profile",
  "events"
];

// src/integrations/xsens/codec.ts
function mvnBound(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new MvnError("input");
  return value;
}
function decodeMvnDatagram(input, options) {
  if (options.profile !== mvnWireProfile) throw new MvnError("input");
  const max = mvnBound(options.maxDatagramBytes ?? 65507, 32, 65507), maxString = mvnBound(options.maxStringBytes ?? 8192, 1, 65507), maxScale = mvnBound(options.maxScaleItems ?? 4096, 1, 4096);
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new MvnError("input");
  if (input.length > max) throw new MvnError("capacity");
  if (input.length < 24) throw new MvnError("format");
  const raw = new Uint8Array(input), view = new DataView(raw.buffer), type = String.fromCharCode(raw[4], raw[5]);
  if (raw[0] !== 77 || raw[1] !== 88 || raw[2] !== 84 || raw[3] !== 80 || !/^[0-9a-fA-F]{2}$/.test(type))
    throw new MvnError("format");
  const header = Object.freeze({
    type,
    sampleCounter: view.getUint32(6),
    datagramCounter: raw[10],
    fragmentIndex: raw[10] & 127,
    lastFragment: !!(raw[10] & 128),
    itemCount: raw[11],
    timeCodeMs: view.getUint32(12),
    characterId: raw[16],
    bodySegments: raw[17],
    props: raw[18],
    fingerSegments: raw[19],
    reserved: Object.freeze([raw[20], raw[21]]),
    payloadBytes: view.getUint16(22)
  });
  if (header.payloadBytes !== raw.length - 24) throw new MvnError("format");
  let offset = 24;
  const ensure = (n) => {
    if (offset + n > raw.length) throw new MvnError("format");
  };
  const u32 = () => {
    ensure(4);
    const n = view.getUint32(offset);
    offset += 4;
    return n;
  };
  const u16 = () => {
    ensure(2);
    const n = view.getUint16(offset);
    offset += 2;
    return n;
  };
  const floats = (n) => {
    ensure(n * 4);
    const a = [];
    for (let i = 0; i < n; i++, offset += 4) a.push(view.getFloat32(offset));
    return Object.freeze(a);
  };
  const v3 = () => floats(3), q4 = () => floats(4);
  const string = () => {
    const n = u32();
    if (n > maxString) throw new MvnError("capacity");
    ensure(n);
    let s;
    try {
      s = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        raw.subarray(offset, offset + n)
      );
    } catch {
      throw new MvnError("format");
    }
    offset += n;
    return s;
  };
  const finite = (...arrays) => arrays.every((a) => a.every(Number.isFinite));
  const rows = (bytes, read) => {
    if (header.payloadBytes !== header.itemCount * bytes)
      throw new MvnError("format");
    const items = [];
    for (let i = 0; i < header.itemCount; i++)
      items.push(Object.freeze(read()));
    return Object.freeze(items);
  };
  let data;
  switch (type) {
    case "01":
      data = {
        kind: "euler",
        segments: rows(28, () => {
          const segmentId = u32(), position = v3(), rotation = v3();
          return {
            segmentId,
            position,
            rotation,
            finite: finite(position, rotation)
          };
        })
      };
      break;
    case "02":
    case "05":
      data = {
        kind: type === "02" ? "quaternion" : "unity",
        segments: rows(32, () => {
          const segmentId = u32(), position = v3(), orientation = q4();
          return {
            segmentId,
            position,
            orientation,
            finite: finite(position, orientation)
          };
        })
      };
      break;
    case "03":
      data = {
        kind: "points",
        points: rows(16, () => {
          const pointId = u32(), position = v3();
          return { pointId, position, finite: finite(position) };
        })
      };
      break;
    case "12": {
      const text = string();
      data = {
        kind: "metadata",
        text,
        lines: Object.freeze(
          text.split("\n").map((text2) => {
            const at = text2.indexOf(":");
            return Object.freeze(
              at < 0 ? { text: text2 } : { text: text2, name: text2.slice(0, at), value: text2.slice(at + 1) }
            );
          })
        )
      };
      break;
    }
    case "13": {
      const s = u32();
      if (s > maxScale) throw new MvnError("capacity");
      const segments = [];
      for (let i = 0; i < s; i++) {
        const name = string(), position = v3();
        segments.push(
          Object.freeze({ name, position, finite: finite(position) })
        );
      }
      const p = u32();
      if (p + s > maxScale) throw new MvnError("capacity");
      const points = [];
      for (let i = 0; i < p; i++) {
        const segmentId = u16(), pointId = u16(), name = string(), flags = u32(), position = v3();
        points.push(
          Object.freeze({
            segmentId,
            pointId,
            name,
            flags,
            position,
            finite: finite(position)
          })
        );
      }
      data = {
        kind: "scale",
        segments: Object.freeze(segments),
        points: Object.freeze(points)
      };
      break;
    }
    case "20":
      data = {
        kind: "joints",
        joints: rows(20, () => {
          const parentPointId = u32(), childPointId = u32(), rotation = v3();
          return {
            parentPointId,
            childPointId,
            rotation,
            finite: finite(rotation)
          };
        })
      };
      break;
    case "21":
      data = {
        kind: "linear",
        segments: rows(40, () => {
          const segmentId = u32(), position = v3(), velocity = v3(), acceleration = v3();
          return {
            segmentId,
            position,
            velocity,
            acceleration,
            finite: finite(position, velocity, acceleration)
          };
        })
      };
      break;
    case "22":
      data = {
        kind: "angular",
        segments: rows(44, () => {
          const segmentId = u32(), orientation = q4(), angularVelocity = v3(), angularAcceleration = v3();
          return {
            segmentId,
            orientation,
            angularVelocity,
            angularAcceleration,
            finite: finite(orientation, angularVelocity, angularAcceleration)
          };
        })
      };
      break;
    case "23":
      data = {
        kind: "trackers",
        trackers: rows(68, () => {
          const segmentId = u32(), orientation = q4(), freeAcceleration = v3(), acceleration = v3(), angularVelocity = v3(), magneticField = v3();
          return {
            segmentId,
            orientation,
            freeAcceleration,
            acceleration,
            angularVelocity,
            magneticField,
            finite: finite(
              orientation,
              freeAcceleration,
              acceleration,
              angularVelocity,
              magneticField
            )
          };
        })
      };
      break;
    case "24": {
      if (header.payloadBytes !== 12) throw new MvnError("format");
      const position = v3();
      data = { kind: "center-of-mass", position, finite: finite(position) };
      break;
    }
    case "25": {
      const text = string();
      if (!/^\d\d:[0-5]\d:[0-5]\d\.\d{3}$/.test(text))
        throw new MvnError("format");
      data = { kind: "time-code", text };
      break;
    }
    default:
      data = { kind: "unknown" };
      offset = raw.length;
  }
  if (offset !== raw.length) throw new MvnError("format");
  return Object.freeze({ header, data: Object.freeze(data), raw });
}

// src/integrations/xsens/client.ts
import { connectDatagramFeed } from "./datagrams.js";
async function connectMvn(input) {
  const o = { ...input }, characterId = mvnBound(o.characterId, 0, 255);
  if (o.profile !== mvnWireProfile) throw new MvnError("input");
  mvnBound(o.maxDatagramBytes ?? 65507, 32, 65507);
  mvnBound(o.maxStringBytes ?? 8192, 1, 65507);
  mvnBound(o.maxScaleItems ?? 4096, 1, 4096);
  const feed = await connectDatagramFeed(
    { ...o, maxPacketsPerDatagram: 1 },
    MvnError,
    (d, c) => ({
      packetCount: 1,
      batch: {
        source: c.source,
        packet: decodeMvnDatagram(d.bytes, o),
        receivedTimeMs: d.receivedTimeMs,
        peer: d.peer ? Object.freeze({ ...d.peer }) : void 0,
        receivedDatagramIndex: c.index,
        clockId: `mvn:${encodeURIComponent(c.source.connectionId)}:${encodeURIComponent(c.source.deviceId)}:character-${d.bytes[16]}`,
        clock: "mvn-recording-milliseconds-no-utc",
        completeness: "datagram-only"
      }
    })
  );
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    characterId,
    profile: mvnWireProfile
  });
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

// src/integrations/xsens/device.ts
function mvnDevice(input) {
  const o = { ...input, source: { ...input.source } }, metrics = Array.from(input.metrics ?? mvnMetrics), routes = {};
  if (!metrics.length || metrics.length > mvnMetrics.length || new Set(metrics).size !== metrics.length || metrics.some((m) => !mvnMetrics.includes(m)))
    throw new MvnError("input");
  for (const metric of metrics)
    routes[metric] = {
      read: (c) => c.read(),
      select: (r, c) => {
        if (r.packet.header.characterId !== c.characterId) return;
        const data = r.packet.data;
        if (metric === "activity")
          return ["metadata", "scale", "time-code", "unknown"].includes(
            data.kind
          ) ? void 0 : data;
        if (metric === "profile")
          return data.kind === "metadata" || data.kind === "scale" ? data : void 0;
        if (metric === "events") {
          if (data.kind !== "time-code") return;
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: r.packet.header.timeCodeMs,
                    unit: "ms",
                    clockId: r.clockId
                  },
                  code: { system: "Xsens-MVN-time-code", value: data.text }
                }
              ]
            },
            raw: [r],
            done: false
          };
        }
        let readings;
        if (data.kind === "trackers")
          readings = data.trackers.map((t) => {
            const values = metric === "accelerometer" ? t.acceleration : metric === "gyroscope" ? t.angularVelocity : t.magneticField;
            return {
              segmentId: t.segmentId,
              values,
              finite: values.every(Number.isFinite),
              unit: "native-unspecified",
              frame: "sensor-local"
            };
          });
        else if (metric === "accelerometer" && data.kind === "linear")
          readings = data.segments.map((t) => ({
            segmentId: t.segmentId,
            values: t.acceleration,
            finite: t.acceleration.every(Number.isFinite),
            unit: "native-unspecified",
            frame: "segment-global"
          }));
        else if (metric === "gyroscope" && data.kind === "angular")
          readings = data.segments.map((t) => ({
            segmentId: t.segmentId,
            values: t.angularVelocity,
            finite: t.angularVelocity.every(Number.isFinite),
            unit: "native-unspecified",
            frame: "segment-global"
          }));
        else return;
        return {
          readings: Object.freeze(readings.map((r2) => Object.freeze(r2))),
          clock: r.clock,
          clockId: r.clockId,
          timeCodeMs: r.packet.header.timeCodeMs,
          sampleCounter: r.packet.header.sampleCounter,
          fragmentIndex: r.packet.header.fragmentIndex,
          lastFragment: r.packet.header.lastFragment,
          completeness: r.completeness
        };
      }
    };
  return pullDevice({
    id: "xsens:mvn-network",
    transport: "mvn-datagrams",
    routes,
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new MvnError("ownership");
      return connectMvn({ ...o, signal });
    }
  });
}
export {
  MvnError,
  connectMvn,
  decodeMvnDatagram,
  mvnDevice,
  mvnMetrics,
  mvnWireProfile
};
