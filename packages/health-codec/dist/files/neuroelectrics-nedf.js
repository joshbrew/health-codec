// src/integrations/neuroelectrics/nedf/header.ts
import { readXml } from "./xml.js";
import { HealthImportError as E, utf8 } from "./binary.js";
var NEDF_HEADER_BYTES = 10240;
async function readNeuroelectricsNedfHeader(input, options = {}) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.length !== NEDF_HEADER_BYTES)
    throw new E("input");
  const bytes = new Uint8Array(input), nul = bytes.indexOf(0), end = nul < 0 ? bytes.length : nul;
  const xml = utf8(bytes.subarray(0, end)), stack = [];
  let root;
  for await (const e of readXml(xml, {
    maxBytes: 10240,
    maxTokenChars: 10240,
    maxDepth: 16,
    maxAttributes: 16,
    maxEvents: 4096,
    signal: options.signal
  })) {
    if (e.kind === "start") {
      if (e.namespaceURI || e.attributes.some((a) => a.namespaceURI))
        throw new E("unsupported");
      const n = { name: e.localName, text: "", children: [] };
      if (stack.length) stack.at(-1).children.push(n);
      else root = n;
      stack.push(n);
    } else if (e.kind === "text") {
      if (stack.length) stack.at(-1).text += e.text;
    } else if (e.kind === "end") stack.pop();
  }
  if (!root) throw new E("format");
  const child = (n, name, required = false) => {
    const found = n.children.filter((c) => c.name === name);
    if (found.length > 1 || required && !found.length) throw new E("format");
    return found[0];
  };
  const value = (n, name, required = false) => {
    const c = child(n, name, required);
    if (!c) return void 0;
    if (c.children.length) throw new E("format");
    return c.text.trim();
  };
  const number = (v, maximum = 1e9) => {
    if (!v || !/^\d+$/.test(v)) throw new E("format");
    const n = Number(v);
    if (!Number.isSafeInteger(n) || n < 0 || n > maximum)
      throw new E("capacity");
    return n;
  };
  const version = value(root, "NEDFversion", true);
  if (version !== "1.2" && version !== "1.4") throw new E("unsupported");
  const eeg = version === "1.4" ? child(root, "EEGSettings") : root, stim = child(root, "STIMSettings"), details = child(root, "StepDetails");
  if (!eeg) throw new E("unsupported");
  const additional = value(root, "AdditionalChannelStatus");
  if (additional !== void 0 && additional !== "OFF")
    throw new E("unsupported");
  if (version === "1.2" && (stim || child(root, "EEGSettings") || value(root, "AccelerometerData") !== void 0 && value(root, "AccelerometerData") !== "OFF"))
    throw new E("unsupported");
  if (number(value(eeg, "EEGSamplingRate", true)) !== 500)
    throw new E("unsupported");
  const count = number(value(eeg, "TotalNumberOfChannels", true), 256);
  if (count < 1) throw new E("format");
  const maxSamples = options.maxSamples ?? 1e6;
  if (!Number.isSafeInteger(maxSamples) || maxSamples < 0 || maxSamples > 1e9)
    throw new E("input");
  const sampleCount = number(
    value(eeg, "NumberOfRecordsOfEEG", true),
    maxSamples
  ), montage = child(eeg, "EEGMontage", true);
  if (montage.children.length !== count) throw new E("format");
  const labels = /* @__PURE__ */ new Map();
  for (const c of montage.children) {
    if (!/^Channel[1-9]\d*$/.test(c.name) || c.children.length || !c.text.trim() || c.text.trim().length > 256)
      throw new E("format");
    const i = number(c.name.slice(7), count);
    if (!i || labels.has(i)) throw new E("format");
    labels.set(i, c.text.trim());
  }
  const eegChannels = Object.freeze(
    Array.from({ length: count }, (_, i) => {
      const label = labels.get(i + 1);
      if (!label) throw new E("format");
      return Object.freeze({ channelIndex: i, label });
    })
  );
  const accFlag = value(root, "AccelerometerData");
  if (accFlag !== void 0 && !["ON", "OFF"].includes(accFlag))
    throw new E("unsupported");
  const hasAccelerometer = version === "1.4" && accFlag === "ON", accCount = value(root, "NumberOfChannelsOfAccelerometer");
  if (accCount !== void 0 && hasAccelerometer && number(accCount, 256) !== 3)
    throw new E("format");
  if (stim) {
    const n = value(stim, "TotalNumberOfChannels"), records = value(stim, "NumberOfRecordsOfStimulation"), rate = value(stim, "StimulationSamplingRate");
    if (n !== void 0 && number(n, 256) !== count || records !== void 0 && number(records, 2e9) !== sampleCount * 2 || rate !== void 0 && number(rate) !== 1e3)
      throw new E("unsupported");
  }
  const start = version === "1.4" ? details && value(details, "StartDate_firstEEGTimestamp") : value(root, "StartDateEEG");
  if (start !== void 0 && !/^-?\d{1,24}$/.test(start)) throw new E("format");
  const fields = [];
  function visit(n, path) {
    if (!n.children.length) fields.push(Object.freeze({ path, value: n.text }));
    for (const c of n.children) visit(c, path ? path + "/" + c.name : c.name);
  }
  for (const c of root.children) visit(c, c.name);
  const extras = {};
  if (details)
    for (const [key, name] of Object.entries({
      deviceClass: "DeviceClass",
      deviceId: "DeviceID",
      softwareVersion: "SoftwareVersion",
      firmwareVersion: "FirmwareVersion",
      communicationType: "CommunicationType",
      stepName: "StepName"
    })) {
      const v = value(details, name);
      if (v !== void 0) extras[key] = v;
    }
  const expectedFileBytes = NEDF_HEADER_BYTES + sampleCount * (count * (stim ? 9 : 3) + 4) + (hasAccelerometer ? Math.ceil(sampleCount / 5) * 6 : 0);
  if (!Number.isSafeInteger(expectedFileBytes)) throw new E("capacity");
  const filters = {};
  for (const [key, name] of Object.entries({
    line: "LineFilterStatus",
    fir: "FIRFilterStatus",
    eogCorrection: "EOGCorrectionStatus",
    reference: "ReferenceFilterStatus"
  })) {
    const v = value(eeg, name);
    if (v !== void 0) filters[key] = v;
  }
  for (const [key, name] of Object.entries({
    eegUnit: "EEGUnits",
    packetLoss: "NumberOfPacketsLost",
    recordingDuration: "EEGRecordingDuration"
  })) {
    const v = value(eeg, name);
    if (v !== void 0) extras[key] = v;
  }
  const triggerLabels = [], codes = /* @__PURE__ */ new Set(), triggerInfo = child(root, "TriggerInformation");
  for (const n of triggerInfo?.children ?? []) {
    const match = /^Trigger(\d+)$/.exec(n.name);
    if (!match) continue;
    const code = number(match[1], 4294967295);
    if (n.children.length || codes.has(code)) throw new E("format");
    codes.add(code);
    if (n.text.trim())
      triggerLabels.push(Object.freeze({ code, label: n.text }));
  }
  return Object.freeze({
    format: "neuroelectrics-nedf",
    version,
    xml,
    fields: Object.freeze(fields),
    eegChannels,
    sampleRateHz: 500,
    sampleCount,
    hasAccelerometer,
    hasStimulation: !!stim,
    startTimestampMs: start === void 0 ? null : BigInt(start),
    expectedFileBytes,
    filters: Object.freeze(filters),
    triggerLabels: Object.freeze(triggerLabels),
    ...extras
  });
}

// src/integrations/neuroelectrics/nedf/reader.ts
import {
  binaryFile,
  fileBytes,
  checkImportAbort,
  importInteger,
  HealthImportError as E2
} from "./binary.js";
async function openNeuroelectricsNedf(input, options = {}) {
  const o = { ...options }, maxFile = importInteger(
    o.maxFileBytes ?? 268435456,
    NEDF_HEADER_BYTES,
    8 * 1024 ** 3
  ), maxMemory = importInteger(
    o.maxMemoryBytes ?? 67108864,
    NEDF_HEADER_BYTES,
    268435456
  ), maxBlock = importInteger(
    o.maxBlockBytes ?? 8388608,
    NEDF_HEADER_BYTES,
    67108864
  ), batch = importInteger(o.batchSamples ?? 1e3, 5, 65535);
  if (batch % 5) throw new E2("input");
  checkImportAbort(o.signal);
  let source;
  if (input instanceof Uint8Array) {
    if (!(input.buffer instanceof ArrayBuffer) || input.buffer.byteLength > maxMemory || input.length > maxFile)
      throw new E2("capacity");
    source = binaryFile(input);
  } else if (typeof Blob !== "undefined" && input instanceof Blob) {
    if (input.size > maxFile) throw new E2("capacity");
    source = binaryFile(input);
  } else {
    if (!input || typeof input.read !== "function")
      throw new E2("input");
    source = input;
  }
  const size = importInteger(source.size, 0, Number.MAX_SAFE_INTEGER);
  if (size < NEDF_HEADER_BYTES) throw new E2("truncated");
  if (size > maxFile) throw new E2("capacity");
  const read = async (offset, length, signal) => {
    checkImportAbort(o.signal);
    checkImportAbort(signal);
    if (source.size !== size) throw new E2("format", offset);
    let b;
    try {
      b = await fileBytes(source, offset, length, signal ?? o.signal);
    } catch (e) {
      throw e instanceof E2 ? e : new E2("format", offset);
    }
    checkImportAbort(o.signal);
    checkImportAbort(signal);
    if (source.size !== size) throw new E2("format", offset);
    if (b.buffer.byteLength > Math.max(NEDF_HEADER_BYTES, maxBlock))
      throw new E2("capacity", offset);
    return new Uint8Array(b);
  };
  const headerBytes = await read(0, NEDF_HEADER_BYTES, o.signal), header = await readNeuroelectricsNedfHeader(headerBytes, {
    maxSamples: o.maxSamples,
    signal: o.signal
  });
  if (header.expectedFileBytes !== size)
    throw new E2(
      size < header.expectedFileBytes ? "truncated" : "format",
      NEDF_HEADER_BYTES
    );
  const channels = header.eegChannels.length, rowBytes = channels * (header.hasStimulation ? 9 : 3) + 4;
  const counts = (n) => {
    const motion = header.hasAccelerometer ? Math.ceil(n / 5) : 0, raw = n * rowBytes + motion * 6, owned = n * (channels * (header.hasStimulation ? 12 : 4) + 4) + motion * 6;
    return { motion, raw, owned };
  };
  const maximum = counts(Math.min(batch, header.sampleCount));
  if (maximum.raw + maximum.owned > maxBlock) throw new E2("capacity");
  return Object.freeze({
    header,
    headerBytes: () => headerBytes.slice(),
    async *blocks({
      signal
    } = {}) {
      signal = signal && o.signal && signal !== o.signal ? AbortSignal.any([signal, o.signal]) : signal ?? o.signal;
      let first = 0, offset = NEDF_HEADER_BYTES;
      while (first < header.sampleCount) {
        checkImportAbort(signal);
        checkImportAbort(o.signal);
        const n = Math.min(batch, header.sampleCount - first), { motion, raw, owned } = counts(n);
        if (raw + owned > maxBlock) throw new E2("capacity", offset);
        const bytes = await read(offset, raw, signal), view = new DataView(bytes.buffer), eeg = header.eegChannels.map(() => new Int32Array(n)), stim = header.hasStimulation ? header.eegChannels.map(() => new Int32Array(n * 2)) : void 0, acc = header.hasAccelerometer ? Array.from({ length: 3 }, () => new Int16Array(motion)) : void 0, markers = new Uint32Array(n);
        let at = 0;
        const int24 = () => {
          const v = bytes[at] * 65536 + bytes[at + 1] * 256 + bytes[at + 2];
          at += 3;
          return v >= 8388608 ? v - 16777216 : v;
        };
        for (let i = 0; i < n; i++) {
          if (i && i % 4096 === 0) {
            await new Promise((resolve) => setTimeout(resolve, 0));
            checkImportAbort(signal);
            checkImportAbort(o.signal);
          }
          if (acc && i % 5 === 0)
            for (const row of acc) {
              row[i / 5] = view.getInt16(at, false);
              at += 2;
            }
          for (const row of eeg) row[i] = int24();
          if (stim)
            for (let sub = 0; sub < 2; sub++)
              for (const row of stim) row[i * 2 + sub] = int24();
          markers[i] = view.getUint32(at, false);
          at += 4;
        }
        if (at !== raw) throw new E2("format", offset);
        const block = Object.freeze({
          firstSample: first,
          sampleCount: n,
          bytes,
          eeg: Object.freeze(
            eeg.map(
              (values, i) => Object.freeze({ ...header.eegChannels[i], values })
            )
          ),
          markers,
          ...acc ? {
            accelerometer: Object.freeze({
              firstEegSample: first,
              stride: 5,
              sampleCount: motion,
              sampleRateHz: 100,
              channels: Object.freeze(
                acc.map(
                  (values, channelIndex) => Object.freeze({ channelIndex, values })
                )
              )
            })
          } : {},
          ...stim ? {
            stimulation: Object.freeze({
              firstSample: first * 2,
              sampleCount: n * 2,
              sampleRateHz: 1e3,
              channels: Object.freeze(
                stim.map(
                  (values, i) => Object.freeze({ ...header.eegChannels[i], values })
                )
              )
            })
          } : {}
        });
        offset += raw;
        first += n;
        yield block;
      }
      checkImportAbort(signal);
      checkImportAbort(o.signal);
      if (offset !== size || source.size !== size)
        throw new E2("format", offset);
    }
  });
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/files/owned-input.ts
import {
  HealthImportError,
  importInteger as importInteger2,
  checkImportAbort as checkImportAbort2
} from "./binary.js";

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

// src/api/owned-input.ts
function createOwnedInputSession(input, configuration, signal, errors) {
  const bound = (n, d, max) => {
    const value = n === void 0 ? d : n;
    if (!Number.isSafeInteger(value) || value < 1 || value > max)
      throw errors.create("input");
    return value;
  };
  if (signal.aborted) throw errors.create("aborted");
  const options = { ...configuration }, timeout = bound(options.timeoutMs, 5e3, 3e5), closeTimeout = bound(options.closeTimeoutMs, 2e3, 3e4), life = new AbortController();
  if (typeof options.open !== "function" || typeof options.initialize !== "function")
    throw errors.create("input");
  let cleanupConfirmed = false, upstreamUnconfirmed = false, closed = false, busy = false, owned, state, initialized = false, pending, closing, releasing;
  const release = () => releasing ??= Promise.resolve().then(async () => {
    try {
      const receipt = await owned?.close?.();
      if (receipt && typeof receipt === "object" && "forced" in receipt && receipt.forced !== false)
        throw errors.create("source-error");
    } finally {
      owned = void 0;
    }
  });
  const run = async (operation) => {
    if (closed) throw errors.create("closed");
    if (busy) throw errors.create("busy");
    busy = true;
    const until = performance.now() + timeout;
    let failure, timer, abort = () => {
    };
    const stopped = new Promise((_, reject) => {
      abort = () => {
        failure ??= errors.create("aborted");
        reject(failure);
      };
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        failure ??= errors.create("deadline");
        closed = true;
        life.abort();
        reject(failure);
      }, timeout);
    });
    const work = (async () => {
      try {
        const value = await operation();
        if (performance.now() >= until) throw errors.create("deadline");
        if (life.signal.aborted) throw failure ?? errors.create("aborted");
        return value;
      } catch (e) {
        if (e && typeof e === "object") {
          const receipt = Object.getOwnPropertyDescriptor(e, "closeResult");
          if (receipt && "value" in receipt && receipt.value && typeof receipt.value === "object") {
            const forced = Object.getOwnPropertyDescriptor(
              receipt.value,
              "forced"
            );
            if (forced && "value" in forced && forced.value === true)
              upstreamUnconfirmed = true;
          }
        }
        throw errors.sanitize(e);
      } finally {
        if (closed && owned) await release();
      }
    })();
    pending = work;
    try {
      return await Promise.race([work, stopped]);
    } catch (e) {
      closed = true;
      life.abort();
      void work.catch(() => {
      });
      throw errors.sanitize(e);
    } finally {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      void work.then(
        () => {
          busy = false;
          if (pending === work) pending = void 0;
        },
        () => {
          busy = false;
          if (pending === work) pending = void 0;
        }
      );
    }
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    life.abort();
    signal.removeEventListener("abort", abortOuter);
    const cleanup = (async () => {
      await Promise.resolve();
      const work = pending;
      await work?.catch(() => {
      });
      try {
        if (initialized) await options.finalize?.(state);
      } finally {
        try {
          await release();
        } finally {
          state = void 0;
          initialized = false;
        }
      }
    })();
    return closing = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      cleanup.then(
        () => {
          clearTimeout(timer);
          cleanupConfirmed = !upstreamUnconfirmed;
          resolve({ forced: upstreamUnconfirmed });
        },
        () => {
          clearTimeout(timer);
          resolve({ forced: true });
        }
      );
    });
  };
  const abortOuter = () => {
    void close();
  };
  signal.addEventListener("abort", abortOuter, { once: true });
  const ready = run(async () => {
    owned = await options.open(input, life.signal);
    if (!owned || !("input" in owned) || owned.close !== void 0 && typeof owned.close !== "function")
      throw errors.create("input");
    if (life.signal.aborted) {
      await release();
      throw errors.create("aborted");
    }
    state = await options.initialize(owned.input, life.signal);
    initialized = true;
  });
  if (signal.aborted) abortOuter();
  return Object.freeze({
    ready,
    get cleanupConfirmed() {
      return cleanupConfirmed;
    },
    get closed() {
      return closed;
    },
    state: () => {
      if (closed || !initialized) throw errors.create("closed");
      return state;
    },
    run: (operation) => run(async () => operation(state, life.signal)),
    close
  });
}

// src/files/owned-input.ts
function createOwnedFileSession(input, configuration, signal) {
  checkImportAbort2(signal);
  return createOwnedInputSession(
    input,
    {
      ...configuration,
      timeoutMs: importInteger2(configuration.timeoutMs ?? 5e3, 1, 3e5),
      closeTimeoutMs: importInteger2(
        configuration.closeTimeoutMs ?? 2e3,
        1,
        3e4
      )
    },
    signal,
    {
      create: (code) => code === "closed" || code === "busy" || code === "source-error" ? new LocalDeviceError(code) : new HealthImportError(code),
      sanitize: (error) => error instanceof HealthImportError || error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    }
  );
}

// src/integrations/neuroelectrics/nedf/device.ts
import {
  HealthImportError as E3,
  importInteger as importInteger3
} from "./binary.js";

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

// src/integrations/neuroelectrics/nedf/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function calibration(input) {
  if (input === void 0) return void 0;
  if (!input || typeof input.unit !== "string" || !input.unit.trim() || input.unit.length > 256 || !Number.isFinite(input.scale) || !Number.isFinite(input.offset))
    throw new E3("input");
  return Object.freeze({
    unit: input.unit,
    scale: input.scale,
    offset: input.offset
  });
}
function neuroelectricsNedfEeg(r, input, maxBytes = 8388608) {
  const c = calibration(input), block = r.block;
  importInteger3(maxBytes, 10240, 67108864);
  let physical;
  if (c && block) {
    const buffers = /* @__PURE__ */ new Set([
      block.bytes.buffer,
      block.markers.buffer
    ]);
    for (const row of [
      ...block.eeg,
      ...block.stimulation?.channels ?? [],
      ...block.accelerometer?.channels ?? []
    ])
      buffers.add(row.values.buffer);
    let bytes = block.eeg.length * block.sampleCount * 8;
    for (const b of buffers) {
      bytes += b.byteLength;
      if (bytes > maxBytes) throw new E3("capacity");
    }
    physical = Object.freeze({
      unit: c.unit,
      calibration: c,
      channels: Object.freeze(
        block.eeg.map(
          (row) => Object.freeze({
            channelIndex: row.channelIndex,
            label: row.label,
            values: Float64Array.from(row.values, (n) => {
              const v = n * c.scale + c.offset;
              if (!Number.isFinite(v)) throw new E3("format");
              return v;
            })
          })
        )
      )
    });
  }
  return {
    source: r.source,
    unit: "adc-count",
    firstSample: block?.firstSample ?? 0,
    sampleCount: block?.sampleCount ?? 0,
    sampleRateHz: 500,
    clockId: r.clockId,
    channels: block?.eeg ?? [],
    ...physical ? { physical } : {},
    done: r.done
  };
}
function neuroelectricsNedfEvents(r, maxEvents = 4096) {
  importInteger3(maxEvents, 1, 65535);
  const events = [];
  if (!r.block) return events;
  for (let i = 0; i < r.block.markers.length; i++) {
    const value = r.block.markers[i];
    if (value !== 0) {
      if (events.length === maxEvents) throw new E3("capacity");
      events.push({
        clock: {
          kind: "sample",
          index: r.block.firstSample + i,
          sampleRateHz: 500,
          clockId: r.clockId
        },
        code: { system: "neuroelectrics-nic-marker", value }
      });
    }
  }
  return events;
}
function neuroelectricsNedfMotion(r) {
  const motion = r.block?.accelerometer;
  return {
    source: r.source,
    unit: "device-native-count",
    firstEegSample: motion?.firstEegSample ?? 0,
    stride: 5,
    sampleRateHz: 100,
    channels: motion?.channels ?? [],
    clockId: r.clockId,
    done: r.done
  };
}
function connectNeuroelectricsNedf(input, settings, signal) {
  const o = {
    ...settings,
    source: createSource(settings.source),
    parser: { ...settings.parser },
    expected: settings.expected ? {
      ...settings.expected,
      eegLabels: settings.expected.eegLabels ? [...settings.expected.eegLabels] : void 0
    } : void 0
  };
  if (typeof o.open !== "function" || o.accelerometer !== void 0 && typeof o.accelerometer !== "boolean")
    throw new E3("input");
  const session = createOwnedFileSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (v, life) => {
        const candidate = await o.open(v, life);
        if (!candidate || !candidate.input) throw new E3("input");
        const data = candidate.input, memory = data instanceof Uint8Array || typeof Blob !== "undefined" && data instanceof Blob;
        const resource = memory ? candidate.close === void 0 ? void 0 : candidate : data;
        if (resource && typeof resource === "object") {
          if (claimed.has(resource)) throw new LocalDeviceError("busy");
          claimed.add(resource);
        }
        return candidate;
      },
      initialize: async (owned, life) => {
        const parsed = await openNeuroelectricsNedf(owned, {
          ...o.parser,
          signal: life
        }), h = parsed.header, e = o.expected;
        if (e && (e.version !== void 0 && e.version !== h.version || e.hasAccelerometer !== void 0 && e.hasAccelerometer !== h.hasAccelerometer || e.hasStimulation !== void 0 && e.hasStimulation !== h.hasStimulation || e.eegLabels !== void 0 && (e.eegLabels.length !== h.eegChannels.length || e.eegLabels.some(
          (label, i) => label !== h.eegChannels[i].label
        ))))
          throw new E3("format");
        if (o.accelerometer && !h.hasAccelerometer) throw new E3("unsupported");
        return {
          parsed,
          iterator: parsed.blocks({ signal: life })[Symbol.asyncIterator](),
          exhausted: false
        };
      },
      finalize: async (state) => {
        await state.iterator.return?.(void 0);
      }
    },
    signal
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().parsed.header,
    headerBytes: () => session.state().parsed.headerBytes(),
    read: () => session.run(async (state) => {
      if (state.exhausted) throw new LocalDeviceError("closed");
      const value = await state.iterator.next(), block = value.done ? null : value.value, header = state.parsed.header;
      const done = value.done || !!block && block.firstSample + block.sampleCount === header.sampleCount;
      if (done) {
        if (!value.done && !(await state.iterator.next()).done)
          throw new E3("format");
        state.exhausted = true;
      }
      return {
        source: o.source,
        header,
        block,
        clockId: `neuroelectrics-nedf:${JSON.stringify([o.source.targetUserId, o.source.connectionId, o.source.deviceId])}`,
        clock: "recording-sample-index-header-start-not-expanded",
        done
      };
    }),
    close: session.close
  });
}
function neuroelectricsNedfDevice(settings) {
  const o = {
    ...settings,
    source: createSource(settings.source),
    parser: { ...settings.parser },
    expected: settings.expected ? {
      ...settings.expected,
      eegLabels: settings.expected.eegLabels ? Object.freeze([...settings.expected.eegLabels]) : void 0
    } : void 0,
    calibration: calibration(settings.calibration)
  }, maxEvents = importInteger3(o.maxEvents ?? 4096, 1, 65535), maxBytes = o.parser.maxBlockBytes ?? 8388608;
  if (typeof o.open !== "function" || o.accelerometer !== void 0 && typeof o.accelerometer !== "boolean")
    throw new E3("input");
  const read = (c) => c.read();
  const routes = {
    eeg: {
      read,
      select: (r) => neuroelectricsNedfEeg(r, o.calibration, maxBytes)
    },
    events: {
      read,
      select: (r) => neuroelectricsNedfEvents(r, maxEvents)
    },
    ...o.accelerometer ? { accelerometer: { read, select: neuroelectricsNedfMotion } } : {}
  };
  return pullDevice({
    id: "neuroelectrics:nedf",
    transport: "file",
    connect: (input, signal) => connectNeuroelectricsNedf(input, o, signal),
    routes,
    isDone: (r) => r.done
  });
}
export {
  connectNeuroelectricsNedf,
  neuroelectricsNedfDevice,
  neuroelectricsNedfEeg,
  neuroelectricsNedfEvents,
  neuroelectricsNedfMotion,
  openNeuroelectricsNedf,
  readNeuroelectricsNedfHeader
};
