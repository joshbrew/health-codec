// src/integrations/optitrack/types.ts
var NatNetError = class extends Error {
  constructor(code, raw) {
    super(`NatNet ${code}`);
    this.code = code;
    this.raw = raw;
    this.name = "NatNetError";
  }
  code;
  raw;
};
var natNetProfile = "natnet-4.2";
var natNetSignalMetrics = [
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

// src/integrations/optitrack/codec.ts
function natNetBound(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NatNetError("input");
  return n;
}
function decodeNatNetDatagram(input, options) {
  if (options.profile !== natNetProfile) throw new NatNetError("input");
  const maxBytes = natNetBound(options.maxDatagramBytes ?? 65507, 32, 65507), maxItems = natNetBound(options.maxItems ?? 4096, 1, 32768), maxString = natNetBound(options.maxStringBytes ?? 4096, 1, 65507);
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new NatNetError("input");
  if (input.length > maxBytes) throw new NatNetError("capacity");
  if (input.length < 4) throw new NatNetError("format");
  const raw = new Uint8Array(input), view = new DataView(raw.buffer), messageId = view.getUint16(0, true), payloadBytes = view.getUint16(2, true);
  if (payloadBytes !== raw.length - 4) throw new NatNetError("format");
  let at = 4, end = raw.length, items = 0;
  const ensure = (n) => {
    if (n < 0 || at + n > end) throw new NatNetError("format");
  }, budget = (n) => {
    if (n < 0) throw new NatNetError("format");
    items += n;
    if (items > maxItems) throw new NatNetError("capacity");
    return n;
  };
  const i32 = () => {
    ensure(4);
    const n = view.getInt32(at, true);
    at += 4;
    return n;
  }, u32 = () => {
    ensure(4);
    const n = view.getUint32(at, true);
    at += 4;
    return n;
  }, i16 = () => {
    ensure(2);
    const n = view.getInt16(at, true);
    at += 2;
    return n;
  }, f32 = () => {
    ensure(4);
    const n = view.getFloat32(at, true);
    at += 4;
    return n;
  }, f64 = () => {
    ensure(8);
    const n = view.getFloat64(at, true);
    at += 8;
    return n;
  }, u64 = () => {
    ensure(8);
    const n = view.getBigUint64(at, true);
    at += 8;
    return n;
  };
  const count = () => budget(i32()), array = (n, read) => {
    const a = [];
    for (let i = 0; i < n; i++) a.push(read());
    return Object.freeze(a);
  }, v3 = () => Object.freeze([f32(), f32(), f32()]), q4 = () => Object.freeze([f32(), f32(), f32(), f32()]);
  const string = () => {
    budget(1);
    const start = at;
    while (at < end && raw[at]) {
      if (at - start >= maxString) throw new NatNetError("capacity");
      at++;
    }
    if (at === end) throw new NatNetError("format");
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        raw.subarray(start, at)
      );
    } catch {
      throw new NatNetError("format");
    }
    at++;
    return text;
  };
  const scope = (length, read) => {
    ensure(length);
    const outer = end;
    end = at + length;
    try {
      const value = read();
      if (at !== end) throw new NatNetError("format");
      return value;
    } finally {
      end = outer;
    }
  };
  const section = (read) => {
    const n = count(), length = i32();
    return scope(length, () => array(n, read));
  };
  const finite = (...a) => a.every((v) => v.every(Number.isFinite));
  const rigid = () => {
    const id = i32(), position = v3(), orientation = q4(), meanError = f32(), params = i16();
    return Object.freeze({
      id,
      position,
      orientation,
      meanError,
      params,
      trackingValid: !!(params & 1),
      finite: finite(position, orientation, [meanError])
    });
  };
  const marker = () => {
    const id = i32(), position = v3(), size = f32(), params = i16(), residual = f32();
    return Object.freeze({
      id,
      position,
      size,
      params,
      residual,
      finite: finite(position, [size, residual])
    });
  };
  const analog = () => {
    const id = i32(), channels = array(count(), () => {
      const n = count();
      ensure(n * 4);
      const samples = new Float32Array(n), mask = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        samples[i] = f32();
        mask[i] = Number.isFinite(samples[i]) ? 1 : 0;
      }
      return { samples, finite: mask };
    });
    return Object.freeze({
      id,
      channels: Object.freeze(
        channels.map((c, index) => Object.freeze({ ...c, index }))
      )
    });
  };
  const bodyDescription = () => {
    const name = string(), id = i32(), parentId = i32(), offset = v3(), orientationOffset = q4(), n = count(), positions = array(n, v3), labels = array(n, i32), names = array(n, string);
    return Object.freeze({
      name,
      id,
      parentId,
      offset,
      orientationOffset,
      markers: Object.freeze(
        positions.map(
          (position, i) => Object.freeze({ position, requiredLabel: labels[i], name: names[i] })
        )
      )
    });
  };
  const description = () => {
    const type = i32(), length = i32(), start = at;
    let value;
    return scope(length, () => {
      const bytes = raw.subarray(start, end);
      switch (type) {
        case 0:
          value = {
            type,
            kind: "marker-set",
            name: string(),
            markerNames: array(count(), string),
            raw: bytes
          };
          break;
        case 1:
          value = {
            type,
            kind: "rigid-body",
            body: bodyDescription(),
            raw: bytes
          };
          break;
        case 2: {
          const name = string(), id = i32(), rigidBodies = array(count(), bodyDescription);
          value = { type, kind: "skeleton", name, id, rigidBodies, raw: bytes };
          break;
        }
        case 3: {
          const id = i32(), serial = string(), width = f32(), length2 = f32(), origin = v3(), calibration = array(12, () => array(12, f32)), corners = array(4, v3), plateType = i32(), channelDataType = i32(), channelNames = array(count(), string);
          value = {
            type,
            kind: "force-plate",
            id,
            serial,
            width,
            length: length2,
            origin,
            calibration,
            corners,
            plateType,
            channelDataType,
            channelNames,
            raw: bytes
          };
          break;
        }
        case 4: {
          const id = i32(), name = string(), serial = string(), deviceType = i32(), channelDataType = i32(), channelNames = array(count(), string);
          value = {
            type,
            kind: "device",
            id,
            name,
            serial,
            deviceType,
            channelDataType,
            channelNames,
            raw: bytes
          };
          break;
        }
        case 5:
          value = {
            type,
            kind: "camera",
            name: string(),
            position: v3(),
            orientation: q4(),
            raw: bytes
          };
          break;
        case 6: {
          const name = string(), assetType = i32(), id = i32(), rigidBodies = array(count(), bodyDescription), markers = array(
            count(),
            () => Object.freeze({
              name: string(),
              id: i32(),
              position: v3(),
              size: f32(),
              params: i16()
            })
          );
          value = {
            type,
            kind: "asset",
            name,
            assetType,
            id,
            rigidBodies,
            markers,
            raw: bytes
          };
          break;
        }
        default:
          value = { type, kind: "unknown", raw: bytes };
          at = end;
      }
      return Object.freeze(value);
    });
  };
  let data;
  if (messageId === 7) {
    if (payloadBytes >= 6 && view.getInt16(raw.length - 6, true) & 4) {
      if (view.getInt32(raw.length - 4, true) !== 0)
        throw new NatNetError("format");
      data = {
        kind: "bitstream-change",
        params: view.getInt16(raw.length - 6, true)
      };
      at = end;
    } else {
      const frameNumber = i32(), markerSets = section(
        () => Object.freeze({ name: string(), positions: array(count(), v3) })
      ), otherMarkers = section(v3), rigidBodies = section(rigid), skeletons = section(
        () => Object.freeze({ id: i32(), rigidBodies: array(count(), rigid) })
      ), assets = section(
        () => Object.freeze({
          id: i32(),
          rigidBodies: array(count(), rigid),
          markers: array(count(), marker)
        })
      ), labeledMarkers = section(marker), forcePlates = section(analog), devices = section(analog);
      const timecode = u32(), timecodeSubframe = u32(), timestamp = f64(), cameraMidExposureTicks = u64(), cameraDataReceivedTicks = u64(), transmitTicks = u64(), precisionSeconds = u32(), precisionFraction = u32(), params = i16();
      if (i32() !== 0) throw new NatNetError("format");
      data = {
        kind: "frame",
        frameNumber,
        markerSets,
        otherMarkers,
        rigidBodies,
        skeletons,
        assets,
        labeledMarkers,
        forcePlates,
        devices,
        timecode,
        timecodeSubframe,
        timestamp,
        cameraMidExposureTicks,
        cameraDataReceivedTicks,
        transmitTicks,
        precisionSeconds,
        precisionFraction,
        params,
        recording: !!(params & 1),
        trackedModelsChanged: !!(params & 2),
        completeness: "single-packet"
      };
    }
  } else if (messageId === 5)
    data = {
      kind: "model-definitions",
      descriptions: array(count(), description)
    };
  else if (messageId === 1) {
    ensure(264);
    const stop = raw.subarray(at, at + 256).indexOf(0);
    if (stop < 0) throw new NatNetError("format");
    if (stop > maxString) throw new NatNetError("capacity");
    budget(1);
    let application;
    try {
      application = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true
      }).decode(raw.subarray(at, at + stop));
    } catch {
      throw new NatNetError("format");
    }
    at += 256;
    const version = () => {
      const v = Object.freeze([...raw.subarray(at, at + 4)]);
      at += 4;
      return v;
    };
    const applicationVersion = version(), natNetVersion = version();
    let connection;
    if (at < end) {
      ensure(15);
      const highResClockFrequency = u64(), dataPort = view.getUint16(at, true);
      at += 2;
      const flag = raw[at++];
      if (flag !== 0 && flag !== 1) throw new NatNetError("format");
      const multicastAddress = version();
      connection = Object.freeze({
        highResClockFrequency,
        dataPort,
        isMulticast: !!flag,
        multicastAddress
      });
    }
    const extra = raw.subarray(at, end);
    at = end;
    data = {
      kind: "server-info",
      application,
      applicationVersion,
      natNetVersion,
      connection,
      extra
    };
  } else if (messageId === 3 && payloadBytes === 4)
    data = { kind: "response-code", value: i32() };
  else if (messageId === 3 || messageId === 8)
    data = {
      kind: messageId === 3 ? "response-text" : "message",
      text: string()
    };
  else {
    data = { kind: "unknown", payload: raw.subarray(at, end) };
    at = end;
  }
  if (at !== end) throw new NatNetError("format");
  return Object.freeze({
    messageId,
    payloadBytes,
    data: Object.freeze(data),
    raw
  });
}

// src/integrations/optitrack/client.ts
import { connectDatagramFeed } from "./datagrams.js";
async function connectNatNet(input) {
  const o = { ...input };
  if (o.profile !== natNetProfile) throw new NatNetError("input");
  natNetBound(o.maxItems ?? 4096, 1, 32768);
  natNetBound(o.maxStringBytes ?? 4096, 1, 65507);
  const feed = await connectDatagramFeed(
    { ...o, maxPacketsPerDatagram: 1 },
    NatNetError,
    (d, c) => {
      const packet = decodeNatNetDatagram(d.bytes, o);
      if (packet.data.kind === "bitstream-change")
        throw new NatNetError("version", packet.raw);
      return {
        packetCount: 1,
        batch: {
          source: c.source,
          packet,
          receivedTimeMs: d.receivedTimeMs,
          receivedDatagramIndex: c.index,
          peer: d.peer ? Object.freeze({ ...d.peer }) : void 0,
          clock: "natnet-native-timestamp-no-utc",
          clockId: `natnet:${encodeURIComponent(c.source.connectionId)}:${encodeURIComponent(c.source.deviceId)}`
        }
      };
    }
  );
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    profile: natNetProfile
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
  for (const [key2, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key2) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key2, Object.freeze({ ...value }));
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

// src/integrations/optitrack/device.ts
var key = (c) => {
  if (!c || c.kind !== "force-plate" && c.kind !== "device" || !Number.isInteger(c.id) || c.id < -2147483648 || c.id > 2147483647 || !Number.isInteger(c.channel) || c.channel < 0 || c.channel > 32767)
    throw new NatNetError("input");
  return `${c.kind}:${c.id}:${c.channel}`;
};
function natNetDevice(input) {
  const o = { ...input, source: { ...input.source } }, channels = input.channels ?? {}, bindings = /* @__PURE__ */ new Map();
  if (!channels || typeof channels !== "object" || Array.isArray(channels))
    throw new NatNetError("input");
  for (const [k, list] of Object.entries(channels)) {
    if (!natNetSignalMetrics.includes(
      k
    ) || !Array.isArray(list) || !list.length || list.length > 64)
      throw new NatNetError("input");
    const selected = new Set(list.map(key));
    if (selected.size !== list.length) throw new NatNetError("input");
    bindings.set(k, selected);
  }
  const metrics = Array.from(
    input.metrics ?? ["activity", "events", ...bindings.keys()]
  ), routes = {};
  if (!metrics.length || new Set(metrics).size !== metrics.length || metrics.some(
    (m) => !["activity", "events", "profile"].includes(m) && !bindings.has(m)
  ))
    throw new NatNetError("input");
  for (const metric of metrics)
    routes[metric] = {
      read: (c) => c.read(),
      select: (r) => {
        const data = r.packet.data;
        if (metric === "profile")
          return data.kind === "model-definitions" ? data.descriptions : void 0;
        if (data.kind !== "frame") return;
        if (metric === "activity") return data;
        if (metric === "events")
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: data.frameNumber,
                    unit: "frame",
                    clockId: r.clockId + ":frame"
                  },
                  code: {
                    system: "OptiTrack-NatNet-frame",
                    value: data.frameNumber
                  }
                }
              ]
            },
            raw: [r],
            done: false
          };
        const selected = [];
        for (const [kind, devices] of [
          ["force-plate", data.forcePlates],
          ["device", data.devices]
        ])
          for (const device of devices)
            for (const channel of device.channels)
              if (bindings.get(metric).has(key({ kind, id: device.id, channel: channel.index })))
                selected.push(
                  Object.freeze({
                    kind,
                    id: device.id,
                    channel: channel.index,
                    samples: channel.samples,
                    finite: channel.finite,
                    unit: "native-unspecified"
                  })
                );
        return selected.length ? {
          frameNumber: data.frameNumber,
          timestamp: data.timestamp,
          clockId: r.clockId,
          channels: Object.freeze(selected)
        } : void 0;
      }
    };
  return pullDevice({
    id: "optitrack:natnet",
    transport: "natnet-datagrams",
    routes,
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new NatNetError("ownership");
      return connectNatNet({ ...o, signal });
    }
  });
}
export {
  NatNetError,
  connectNatNet,
  decodeNatNetDatagram,
  natNetDevice,
  natNetProfile,
  natNetSignalMetrics
};
