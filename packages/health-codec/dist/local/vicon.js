// src/integrations/vicon/types.ts
var ViconError = class extends Error {
  constructor(code) {
    super(`Vicon ${code}`);
    this.code = code;
    this.name = "ViconError";
  }
  code;
};
var viconOscProfile = "tracker-4.3-osc";
var viconSignalMetrics = [
  "emg",
  "ecg",
  "eeg",
  "ppg",
  "eda",
  "pressure",
  "temperature",
  "accelerometer",
  "gyroscope",
  "magnetometer",
  "power",
  "respiration"
];

// src/integrations/vicon/codec.ts
import {
  decodeOscDatagram,
  oscNumbers,
  OscError,
  oscBound
} from "./osc.js";
function viconBound(n, min, max) {
  try {
    return oscBound(n, min, max);
  } catch {
    throw new ViconError("input");
  }
}
function decodeViconOscDatagram(input, options) {
  if (options.profile !== viconOscProfile) throw new ViconError("input");
  const maxValues = viconBound(options.maxValuesPerMessage ?? 4096, 12, 16384);
  try {
    const decoded = decodeOscDatagram(input, options);
    if (decoded.kind !== "bundle") throw new ViconError("format");
    const numeric = (m, pattern) => {
      if (!pattern.test(m.typeTags)) throw new ViconError("format");
      return oscNumbers(m, maxValues + 1);
    };
    const vector = (n) => Object.freeze([...n]);
    const finite = (v) => v.every((x) => typeof x === "bigint" || Number.isFinite(x));
    const records = [];
    let frame;
    for (const native of decoded.messages) {
      const path = native.address.split("/");
      let record;
      if (native.address === "/vicon/frame") {
        if (frame) throw new ViconError("format");
        const n = numeric(native, /^,[ih]f(?:i{9})?$/);
        const timecode = n.length === 11 ? Object.freeze({
          hours: n[2],
          minutes: n[3],
          seconds: n[4],
          frames: n[5],
          subframes: n[6],
          fieldFlag: n[7],
          standard: n[8],
          subframesPerFrame: n[9],
          userBits: n[10]
        }) : void 0;
        frame = Object.freeze({
          kind: "frame",
          numberType: native.typeTags[1],
          frameNumber: n[0],
          frameRate: n[1],
          timecode,
          finite: finite(n),
          native
        });
        record = frame;
      } else if (path[1] === "vicon" && (path[2] === "seg" || path[2] === "marker") && (path.length === 4 || path.length === 5) && path.slice(3).every(Boolean)) {
        const segment = path[2] === "seg", n = numeric(native, segment ? /^,f{12}$/ : /^,f{3}$/), name = path.at(-1), subject = path.length === 5 ? path[3] : void 0, translation = vector(n.slice(0, 3));
        record = segment ? {
          kind: "segment",
          subject,
          name,
          translation,
          rotation: vector(n.slice(3)),
          finite: finite(n),
          unit: "native-unspecified",
          coordinateFrame: "native-global-unmodified",
          native
        } : {
          kind: "marker",
          subject,
          name,
          translation,
          finite: finite(n),
          unit: "native-unspecified",
          native
        };
      } else if (path[1] === "vicon" && path[2] === "unlabeled" && path.length === 4 && /^\d+$/.test(path[3])) {
        const n = numeric(native, /^,f{3}$/);
        record = {
          kind: "unlabeled",
          index: path[3],
          translation: vector(n),
          finite: finite(n),
          unit: "native-unspecified",
          native
        };
      } else if (path[1] === "vicon" && path[2] === "2D" && path.length === 4 && path[3]) {
        const n = numeric(native, /^,if*$/), count = n[0];
        if (count < 0 || n.length !== 1 + count * 3)
          throw new ViconError("format");
        const centroids = [];
        for (let i = 0; i < count; i++) {
          const start = 1 + i * 3, values = n.slice(start, start + 3);
          centroids.push(
            Object.freeze({
              position: vector(values.slice(0, 2)),
              radius: values[2],
              finite: finite(values)
            })
          );
        }
        record = {
          kind: "centroids",
          cameraId: path[3],
          centroids: Object.freeze(centroids),
          unit: "native-unspecified",
          native
        };
      } else if (path[1] === "vicon" && path[2] === "device" && path.length === 6 && path.slice(3).every(Boolean)) {
        const n = numeric(native, /^,if*$/), count = n[0];
        if (count < 0 || count !== n.length - 1) throw new ViconError("format");
        const samples = new Float32Array(count), mask = new Uint8Array(count);
        for (let i = 0; i < count; i++) {
          samples[i] = n[i + 1];
          mask[i] = Number.isFinite(samples[i]) ? 1 : 0;
        }
        record = {
          kind: "device",
          device: path[3],
          output: path[4],
          component: path[5],
          samples,
          finite: mask,
          unit: "native-unspecified",
          native
        };
      } else record = { kind: "unknown", native };
      records.push(Object.freeze(record));
    }
    if (!frame) throw new ViconError("format");
    return Object.freeze({
      ...decoded,
      frame,
      records: Object.freeze(records),
      completeness: "datagram-only"
    });
  } catch (e) {
    if (e instanceof OscError) throw new ViconError(e.code);
    throw e;
  }
}

// src/integrations/vicon/client.ts
import { connectDatagramFeed } from "./datagrams.js";
async function connectViconOsc(input) {
  const o = { ...input };
  if (o.profile !== viconOscProfile) throw new ViconError("input");
  viconBound(o.maxBundleDepth ?? 8, 1, 16);
  viconBound(o.maxValuesPerMessage ?? 4096, 12, 16384);
  const feed = await connectDatagramFeed(o, ViconError, (d, c) => {
    const packet = decodeViconOscDatagram(d.bytes, o);
    return {
      packetCount: packet.messages.length,
      batch: {
        source: c.source,
        packet,
        receivedTimeMs: d.receivedTimeMs,
        receivedDatagramIndex: c.index,
        peer: d.peer ? Object.freeze({ ...d.peer }) : void 0,
        clock: "vicon-native-frame-no-utc",
        clockId: `vicon:${encodeURIComponent(c.source.connectionId)}:${encodeURIComponent(c.source.deviceId)}`
      }
    };
  });
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    profile: viconOscProfile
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

// src/integrations/vicon/device.ts
function viconDeviceAddress(c) {
  if (!c || typeof c !== "object") throw new ViconError("input");
  for (const s of [c.device, c.output, c.component])
    if (typeof s !== "string" || !s.length || s.length > 256 || /[^\x20-\x7e]|\//.test(s))
      throw new ViconError("input");
  return `/vicon/device/${c.device}/${c.output}/${c.component}`;
}
function viconOscDevice(input) {
  const o = { ...input, source: { ...input.source } }, channels = input.channels ?? {}, bindings = /* @__PURE__ */ new Map();
  if (!channels || typeof channels !== "object" || Array.isArray(channels))
    throw new ViconError("input");
  for (const [key, list] of Object.entries(channels)) {
    if (!viconSignalMetrics.includes(
      key
    ) || !Array.isArray(list) || !list.length || list.length > 64)
      throw new ViconError("input");
    const addresses = new Set(list.map(viconDeviceAddress));
    if (addresses.size !== list.length) throw new ViconError("input");
    bindings.set(key, addresses);
  }
  const metrics = Array.from(
    input.metrics ?? ["activity", "events", ...bindings.keys()]
  ), routes = {};
  if (!metrics.length || new Set(metrics).size !== metrics.length || metrics.some((m) => m !== "activity" && m !== "events" && !bindings.has(m)))
    throw new ViconError("input");
  for (const metric of metrics)
    routes[metric] = {
      read: (c) => c.read(),
      select: (r) => {
        const { frame, records } = r.packet;
        if (metric === "events")
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: frame.frameNumber,
                    unit: "frame",
                    clockId: r.clockId
                  },
                  code: {
                    system: "Vicon-Tracker-frame",
                    value: typeof frame.frameNumber === "bigint" ? frame.frameNumber.toString() : frame.frameNumber
                  }
                }
              ]
            },
            raw: [r],
            done: false
          };
        if (metric === "activity") {
          const motion = records.filter(
            (x) => ["segment", "marker", "unlabeled", "centroids"].includes(x.kind)
          );
          return motion.length ? {
            frame,
            records: Object.freeze(motion),
            completeness: "datagram-only"
          } : void 0;
        }
        const selected = records.filter(
          (x) => x.kind === "device" && bindings.get(metric).has(x.native.address)
        );
        return selected.length ? {
          frame,
          channels: Object.freeze(selected),
          clockId: r.clockId,
          completeness: "datagram-only"
        } : void 0;
      }
    };
  return pullDevice({
    id: "vicon:tracker-osc",
    transport: "vicon-osc",
    routes,
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new ViconError("ownership");
      return connectViconOsc({ ...o, signal });
    }
  });
}
export {
  ViconError,
  connectViconOsc,
  decodeViconOscDatagram,
  viconDeviceAddress,
  viconOscDevice,
  viconOscProfile,
  viconSignalMetrics
};
