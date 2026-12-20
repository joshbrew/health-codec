// src/integrations/powerlab/types.ts
var LabChartError = class extends Error {
  constructor(code, hresult) {
    super(`LabChart: ${code}`);
    this.code = code;
    this.hresult = hresult;
    this.name = "LabChartError";
  }
  code;
  hresult;
};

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

// src/integrations/powerlab/device.ts
var metrics = [
  "eeg",
  "ecg",
  "eog",
  "emg",
  "ppg",
  "eda",
  "temperature",
  "pressure",
  "bloodPressure",
  "respiration",
  "heartRate",
  "hrv",
  "oxygenSaturation",
  "nirs",
  "accelerometer"
];
var labChartInteger = (n, min = 0, max = 2147483647) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new LabChartError("input");
  return n;
};
function validateLabChartMapping(mapping) {
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new LabChartError("input");
  const entries = Object.entries(mapping).map(([metric, channels]) => {
    if (!metrics.includes(metric) || !Array.isArray(channels) || !channels.length || channels.length > 64)
      throw new LabChartError("input");
    const seen = /* @__PURE__ */ new Set();
    return [
      metric,
      channels.map((c) => {
        labChartInteger(c?.channelNumber, 1, 1024);
        if (seen.has(c.channelNumber)) throw new LabChartError("input");
        seen.add(c.channelNumber);
        for (const t of [c.label, c.unit])
          if (t !== void 0 && (typeof t !== "string" || !t.length || t.length > 256 || /[\x00-\x1f]/.test(t)))
            throw new LabChartError("input");
        return Object.freeze({ ...c });
      })
    ];
  });
  if (!entries.length) throw new LabChartError("input");
  return entries;
}
function labChartEvents(reading) {
  const events = [];
  for (const e of reading.events) {
    if (e.name !== "OnCommentAdded" || e.args.length !== 4) continue;
    const [, channel, record, tick] = e.args;
    if (typeof channel !== "number" || !Number.isSafeInteger(channel) || typeof record !== "number" || !Number.isSafeInteger(record) || typeof tick !== "number" || !Number.isSafeInteger(tick) || tick < 0)
      continue;
    events.push({
      clock: {
        kind: "device",
        value: tick,
        unit: "labchart-record-tick",
        clockId: `labchart-native-block:${JSON.stringify([reading.source.targetUserId, reading.source.connectionId, reading.source.deviceId, record])}`
      },
      code: { system: "adinstruments:labchart-event", value: e.name },
      channel
    });
  }
  return events;
}
var claimed = /* @__PURE__ */ new WeakSet();
function labChartSourceDevice(mapping, options) {
  const selections = validateLabChartMapping(mapping), connect = options?.connect;
  if (typeof connect !== "function" || options.events !== void 0 && typeof options.events !== "boolean")
    throw new LabChartError("input");
  const read = async (c) => {
    try {
      return await c.read();
    } catch (e) {
      if (e instanceof LabChartError && e.code === "closed")
        throw new LocalDeviceError("closed");
      throw e;
    }
  };
  const routes = Object.fromEntries(
    selections.map(([metric, selection]) => [
      metric,
      {
        read,
        select: (r) => {
          if (r.kind !== "waveform") return;
          const source = createSource(r.source);
          let total = 0;
          const channels = selection.map((s) => {
            const c = r.channels.find(
              (c2) => c2.channelNumber === s.channelNumber
            );
            if (!c || !(c.values instanceof Float64Array) || !(c.values.buffer instanceof ArrayBuffer) || (total += c.values.length) > 262144)
              throw new LabChartError("format");
            return { ...s, values: c.values };
          });
          return {
            metric,
            source,
            recordNumber: r.recordNumber,
            requestedTickRange: {
              startTick: r.startTick,
              tickCount: r.tickCount
            },
            secondsPerTick: r.secondsPerTick,
            valueGrid: "native-COM-return-order",
            acquisitionTime: "not-provided",
            done: r.done,
            channels
          };
        }
      }
    ])
  );
  if (options.events === true)
    routes.events = {
      read: (c) => c.getEvents(),
      select: (r) => r.kind === "events" ? {
        data: { events: labChartEvents(r) },
        raw: r.events,
        done: false
      } : void 0
    };
  return pullDevice({
    id: "powerlab:labchart8-com",
    transport: "labchart-com",
    routes,
    connect: async (input, signal) => {
      const c = await connect(input, signal);
      if (!c || typeof c.read !== "function" || typeof c.getEvents !== "function" || typeof c.close !== "function")
        throw new LabChartError("input");
      if (claimed.has(c)) throw new LabChartError("ownership");
      if (c.closed) throw new LabChartError("closed");
      claimed.add(c);
      return c;
    }
  });
}
export {
  LabChartError,
  labChartEvents,
  labChartInteger,
  labChartSourceDevice,
  validateLabChartMapping
};
