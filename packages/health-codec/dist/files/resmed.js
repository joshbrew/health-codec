// src/integrations/resmed/device.ts
import {
  edfDevice
} from "./edf-device.js";
import { HealthImportError } from "./binary.js";
var oximetry = {
  pulse: {
    metric: "heartRate",
    labels: ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"]
  },
  oxygenSaturation: { metric: "oxygenSaturation", labels: ["SpO2", "SpO2.1s"] }
};
var definitions = {
  BRP: {
    flow: { metric: "respiration", labels: ["Flow", "Flow.40ms"] },
    maskPressure: { metric: "pressure", labels: ["Mask Pres", "Press.40ms"] },
    /** Native numeric respiratory-event/trigger-cycle codes;not classified clinical events or boolean flags. */
    respiratoryEventCodes: {
      metric: "respiration",
      labels: ["Resp Event", "TrigCycEvt.40ms"]
    }
  },
  /** Newer stock AS11 standalone trigger/cycle code export;not a clinical event classifier. */
  TCV: {
    respiratoryEventCodes: {
      metric: "respiration",
      labels: ["TrigCycEvt.40ms"]
    }
  },
  PLD: {
    maskPressure: { metric: "pressure", labels: ["Mask Pres", "MaskPress.2s"] },
    /** Press.2s can be mode-dependent;this role deliberately makes no IPAP/therapy-mode claim. */
    nativePressure: {
      metric: "pressure",
      labels: ["Therapy Pres", "Press.2s"]
    },
    leak: {
      metric: "respiration",
      labels: ["Leak", "Leck", "Fuites", "Fuite", "Fuga", "Lekk", "Leak.2s"]
    },
    respiratoryRate: {
      metric: "respiration",
      labels: ["RR", "AF", "FR", "RespRate.2s"]
    },
    minuteVentilation: {
      metric: "respiration",
      labels: ["MV", "VM", "MinVent.2s"]
    },
    tidalVolume: { metric: "respiration", labels: ["Vt", "VC", "TidVol.2s"] },
    inspiratoryExpiratoryRatio: {
      metric: "respiration",
      labels: ["I:E", "IERatio.2s"]
    },
    snore: { metric: "respiration", labels: ["Snore", "Snore.2s"] },
    flowLimitation: {
      metric: "respiration",
      labels: ["FFL Index", "FlowLim.2s"]
    },
    inspiratoryTime: {
      metric: "respiration",
      labels: ["Ti", "B5ITime.2s", "Ti.2s"]
    },
    expiratoryTime: { metric: "respiration", labels: ["Te", "B5ETime.2s"] },
    targetVentilation: {
      metric: "respiration",
      labels: ["TgMV", "TgtVent.2s"]
    },
    inspiratoryPressure: {
      metric: "pressure",
      labels: ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"]
    },
    expiratoryPressure: {
      metric: "pressure",
      labels: [
        "Exp Pres",
        "EprPress.2s",
        "EPAP",
        "S.BL.EPAP",
        "EPRPress.2s",
        "S.S.EPAP"
      ]
    },
    alveolarMinuteVentilation: {
      metric: "respiration",
      labels: ["AlvMinVent.2s"]
    },
    spontaneousCycleRatio: { metric: "respiration", labels: ["CLRatio.2s"] },
    spontaneousTriggerRatio: { metric: "respiration", labels: ["TRRatio.2s"] }
  },
  // The pinned loader routes SA2 through the same SAD oximetry owner;these are filename profiles,not model aliases.
  SAD: oximetry,
  SA2: oximetry,
  EVE: {},
  CSL: {}
};
for (const table of Object.values(definitions)) {
  for (const spec of Object.values(table)) {
    Object.freeze(spec.labels);
    Object.freeze(spec);
  }
  Object.freeze(table);
}
var resmedEdfProfiles = Object.freeze(definitions);
function resmedEdfDevice(kind, channels, options) {
  if (!Object.hasOwn(definitions, kind) || !Array.isArray(channels) || channels.length > 4096)
    throw new HealthImportError("input");
  const table = definitions[kind];
  const events = kind === "EVE" || kind === "CSL";
  if (events && channels.length) throw new HealthImportError("input");
  const mapping = {}, roles = /* @__PURE__ */ new Set(), indices = /* @__PURE__ */ new Set();
  for (const channel of channels) {
    if (!channel || typeof channel.role !== "string" || !Object.hasOwn(table, channel.role))
      throw new HealthImportError("input");
    const spec = table[channel.role];
    if (!spec.labels.includes(channel.label) || roles.has(channel.role) || indices.has(channel.signalIndex))
      throw new HealthImportError("input");
    roles.add(channel.role);
    indices.add(channel.signalIndex);
    (mapping[spec.metric] ??= []).push({
      signalIndex: channel.signalIndex,
      label: channel.label
    });
  }
  return edfDevice(
    mapping,
    {
      ...options,
      format: "edf",
      events,
      id: `resmed:${kind.toLowerCase()}:selected-edf`
    }
  );
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/resmed/card.ts
import {
  connectEdf as connectEdf3
} from "./edf-device.js";
import {
  HealthImportError as HealthImportError8,
  importInteger as importInteger5,
  utf8Length as utf8Length3,
  checkImportAbort as checkImportAbort5,
  fileBytes as fileBytes3,
  binaryFile as binaryFile3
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

// src/integrations/resmed/identification.ts
import {
  HealthImportError as HealthImportError3,
  importInteger as importInteger2,
  utf8Length as utf8Length2,
  fileBytes,
  binaryFile,
  checkImportAbort as checkImportAbort2
} from "./binary.js";

// src/files/json.ts
import { utf8Length } from "./binary.js";
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object2 = c === "{", result = object2 ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object2 ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object2) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object2 ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/files/owned-input.ts
import {
  HealthImportError as HealthImportError2,
  importInteger,
  checkImportAbort
} from "./binary.js";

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
  checkImportAbort(signal);
  return createOwnedInputSession(
    input,
    {
      ...configuration,
      timeoutMs: importInteger(configuration.timeoutMs ?? 5e3, 1, 3e5),
      closeTimeoutMs: importInteger(
        configuration.closeTimeoutMs ?? 2e3,
        1,
        3e4
      )
    },
    signal,
    {
      create: (code) => code === "closed" || code === "busy" || code === "source-error" ? new LocalDeviceError(code) : new HealthImportError2(code),
      sanitize: (error) => error instanceof HealthImportError2 || error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    }
  );
}

// src/integrations/resmed/identification.ts
var settings = (o) => ({
  maxBytes: importInteger2(o.maxBytes ?? 1048576, 1, 16777216),
  maxValues: importInteger2(o.maxValues ?? 16384, 1, 131072),
  maxDepth: importInteger2(o.maxDepth ?? 32, 1, 128),
  maxLines: importInteger2(o.maxLines ?? 16384, 1, 131072),
  maxLineBytes: importInteger2(o.maxLineBytes ?? 65536, 1, 1048576)
});
var object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
function field(fields, key) {
  if (!Object.hasOwn(fields, key)) return { state: "absent", value: null };
  const rawValue = fields[key];
  return typeof rawValue === "string" ? { state: "present", value: rawValue, rawValue } : { state: "invalid-type", value: null, rawValue };
}
function parseOwned(kind, raw, o) {
  if (!["json", "tgt"].includes(kind)) throw new HealthImportError3("input");
  if (raw.length < 1 || raw.length > o.maxBytes)
    throw new HealthImportError3("capacity");
  let sourceText;
  try {
    sourceText = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true
    }).decode(raw);
  } catch {
    throw new HealthImportError3("format");
  }
  const text = sourceText.startsWith("\uFEFF") ? sourceText.slice(1) : sourceText, base = {
    kind: "resmed-identification",
    raw,
    sourceText,
    identity: "reported-file-fields-not-authenticated"
  };
  if (kind === "json") {
    const document = parseBoundedJson(
      text,
      o.maxValues,
      o.maxDepth,
      (code) => new HealthImportError3(code),
      { unsafeIntegers: "bigint" }
    ), flow = object(document) ? document.FlowGenerator : void 0, profiles2 = object(flow) ? flow.IdentificationProfiles : void 0, product = object(profiles2) && object(profiles2.Product) ? profiles2.Product : null, fields2 = product ?? /* @__PURE__ */ Object.create(null);
    return {
      ...base,
      format: "json",
      document,
      product,
      recognized: !!product,
      reported: {
        serialNumber: field(fields2, "SerialNumber"),
        productCode: field(fields2, "ProductCode"),
        productName: field(fields2, "ProductName")
      }
    };
  }
  const lines = [], entries = [], fields = /* @__PURE__ */ Object.create(null), duplicates = /* @__PURE__ */ new Set();
  let start = 0;
  for (let at = 0; at <= text.length; at++) {
    if (at < text.length && text[at] !== "\r" && text[at] !== "\n") continue;
    if (at === text.length && start === at) break;
    if (lines.length >= o.maxLines) throw new HealthImportError3("capacity");
    const line = text.slice(start, at);
    if (utf8Length2(line) > o.maxLineBytes)
      throw new HealthImportError3("capacity");
    const ending = at === text.length ? "none" : text[at] === "\n" ? "lf" : text[at + 1] === "\n" ? "crlf" : "cr", trimmed = line.replace(/^[ \t\v\f]+|[ \t\v\f]+$/g, ""), match = /^#([^\s#]+)(?: (.*))?$/.exec(trimmed), info = { lineNumber: lines.length + 1, text: line, ending };
    if (match) {
      const entry = {
        ...info,
        kind: "entry",
        key: match[1],
        value: match[2] ?? ""
      };
      if (Object.hasOwn(fields, entry.key)) duplicates.add(entry.key);
      fields[entry.key] = entry.value;
      lines.push(entry);
      entries.push(entry);
    } else lines.push({ ...info, kind: trimmed ? "unrecognized" : "blank" });
    if (ending === "crlf") at++;
    start = at + 1;
  }
  return {
    ...base,
    format: "tgt",
    lines,
    entries,
    fields: Object.freeze(fields),
    duplicateKeys: Object.freeze([...duplicates]),
    recognized: ["SRN", "PCD", "PNA"].some((k) => Object.hasOwn(fields, k)),
    reported: {
      serialNumber: field(fields, "SRN"),
      productCode: field(fields, "PCD"),
      productName: field(fields, "PNA")
    }
  };
}
function readResmedIdentification(kind, input, options = {}) {
  const o = settings(options);
  let raw;
  if (typeof input === "string") {
    if (utf8Length2(input) > o.maxBytes) throw new HealthImportError3("capacity");
    raw = new TextEncoder().encode(input);
  } else {
    if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
      throw new HealthImportError3("input");
    if (input.length > o.maxBytes) throw new HealthImportError3("capacity");
    raw = new Uint8Array(input);
  }
  return parseOwned(kind, raw, o);
}
async function loadResmedIdentification(kind, input, inputOptions, signal) {
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source)
  }, o = settings(options);
  if (!["json", "tgt"].includes(kind) || options.source.transport !== "file")
    throw new HealthImportError3("input");
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (native, life) => {
        checkImportAbort2(life);
        const size = native instanceof Uint8Array ? native.byteLength : native?.size;
        importInteger2(size, 1, o.maxBytes);
        let raw;
        if (native instanceof Uint8Array) {
          if (!(native.buffer instanceof ArrayBuffer))
            throw new HealthImportError3("input");
          raw = new Uint8Array(native);
        } else {
          const source = typeof Blob !== "undefined" && native instanceof Blob ? binaryFile(native) : native;
          if (!source || typeof source.read !== "function")
            throw new HealthImportError3("input");
          raw = await fileBytes(source, 0, size, life);
        }
        checkImportAbort2(life);
        return parseOwned(kind, raw, o);
      }
    },
    signal
  );
  let data;
  try {
    await session.ready;
    data = session.state();
  } catch (error) {
    await session.close();
    throw error;
  }
  const close = await session.close();
  return {
    source: options.source,
    data,
    close,
    complete: !close.forced
  };
}
function resmedIdentificationDevice(kind, inputOptions) {
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source)
  };
  settings(options);
  if (!["json", "tgt"].includes(kind) || options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError3("input");
  const routes = {
    profile: {
      read: async (c) => c.reading,
      select: (r) => r.data
    }
  };
  return pullDevice({
    id: "resmed:identification:" + kind,
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (input, signal) => {
      const reading = await loadResmedIdentification(
        kind,
        input,
        options,
        signal
      );
      if (!reading.complete) throw new HealthImportError3("input");
      let closed = false;
      return {
        reading,
        get closed() {
          return closed;
        },
        metadata: () => reading.data,
        async close() {
          closed = true;
        }
      };
    }
  });
}

// src/integrations/resmed/str.ts
import { HealthImportError as HealthImportError4 } from "./binary.js";
import {
  connectEdf
} from "./edf-device.js";

// src/integrations/resmed/str-profile.ts
var profiles = {
  mask: {
    /** Raw signed on/off slot counts. Reference semantics are device-noon minutes, with sentinels unchanged; no epoch intervals. */
    on: ["Mask On", "MaskOn"],
    off: ["Mask Off", "MaskOff"],
    /** Native event-count channel, not a list of clinical events. No on/off-count consistency is assumed. */
    events: ["Mask Events", "MaskEvents"],
    /** Reported duration in the header's unit/calibration, not independently measured sleep time. */
    duration: ["Mask Dur", "Duration"]
  },
  respiration: {
    leakMedian: ["Leak Med", "Leak.50"],
    leakMaximum: ["Leak Max", "Leak.Max"],
    leak95: ["Leak 95", "Leak.95"],
    respiratoryRateMedian: ["RR Med", "RespRate.50"],
    respiratoryRateMaximum: ["RR Max", "RespRate.Max"],
    respiratoryRate95: ["RR 95", "RespRate.95"],
    minuteVentilationMedian: ["Min Vent Med", "MinVent.50"],
    minuteVentilationMaximum: ["Min Vent Max", "MinVent.Max"],
    minuteVentilation95: ["Min Vent 95", "MinVent.95"],
    tidalVolumeMedian: ["Tid Vol Med", "TidVol.50"],
    tidalVolumeMaximum: ["Tid Vol Max", "TidVol.Max"],
    tidalVolume95: ["Tid Vol 95", "TidVol.95"],
    inspiratoryExpiratoryRatioMedian: ["I:E Med"],
    inspiratoryExpiratoryRatioMaximum: ["I:E Max"],
    inspiratoryExpiratoryRatio95: ["I:E 95"],
    /** Reported native indices, not recomputed AHI or a clinical assessment. Header units/offsets are retained. */
    reportedAHI: ["AHI"],
    reportedAI: ["AI"],
    reportedHI: ["HI"],
    reportedUAI: ["UAI"],
    reportedCAI: ["CAI"],
    reportedOAI: ["OAI"],
    reportedCSR: ["CSR"]
  },
  pressure: {
    maskPressureMedian: ["Mask Pres Med", "MaskPress.50"],
    maskPressureMaximum: ["Mask Pres Max", "MaskPress.Max"],
    maskPressure95: ["Mask Pres 95", "MaskPress.95"],
    targetExpiratoryPressureMedian: ["Exp Pres Med", "TgtEPAP.50"],
    targetExpiratoryPressureMaximum: ["Exp Pres Max", "TgtEPAP.Max"],
    targetExpiratoryPressure95: ["Exp Pres 95", "TgtEPAP.95"],
    targetInspiratoryPressureMedian: ["Insp Pres Med", "TgtIPAP.50"],
    targetInspiratoryPressureMaximum: ["Insp Pres Max", "TgtIPAP.Max"],
    targetInspiratoryPressure95: ["Insp Pres 95", "TgtIPAP.95"]
  },
  settings: {
    /** Original numeric code, without AirSense-generation remapping or automatic mode/feature selection. */
    mode: ["Mode"],
    inspiratoryPressure: ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"],
    expiratoryPressure: ["Exp Pres", "EPAP", "S.BL.EPAP", "S.S.EPAP"],
    maximumPressure: ["Max Pressure", "S.AS.MaxPress", "S.A.MaxPress"],
    minimumPressure: ["Min Pressure", "S.AS.MinPress", "S.A.MinPress"],
    setPressure: ["Set Pressure", "S.C.Press"],
    maximumExpiratoryPressure: ["Max EPAP"],
    minimumExpiratoryPressure: ["Min EPAP", "S.VA.MinEPAP"],
    maximumInspiratoryPressure: ["Max IPAP", "S.VA.MaxIPAP"],
    minimumInspiratoryPressure: ["Min IPAP"],
    pressureSupport: ["PS", "S.VA.PS"],
    /** Can occur more than once for different modes; all occurrences remain in header order. */
    minimumPressureSupport: ["Min PS"],
    /** Can occur more than once for different modes; all occurrences remain in header order. */
    maximumPressureSupport: ["Max PS"],
    epr: ["EPR"],
    /** Native level is preserved even when EPR-enabled flags disagree; no gating/default is applied. */
    eprLevel: ["EPR Level", "S.EPR.Level"],
    cpapStartPressure: ["S.C.StartPress"],
    autosetStartPressure: ["S.AS.StartPress"],
    autoStartPressure: ["S.A.StartPress"],
    forHerStartPressure: ["S.AFH.StartPress"],
    bilevelStartPressure: ["S.BL.StartPress"],
    vAutoStartPressure: ["S.VA.StartPress"],
    ivapsStartPressure: ["S.i.StartPress"],
    asvStartPressure: ["S.AV.StartPress"],
    asvAutoStartPressure: ["S.AA.StartPress"],
    ivapsExpiratoryPressure: ["S.i.EPAP"],
    ivapsAutoExpiratoryPressure: ["S.i.EPAPAuto"],
    ivapsMinimumPressureSupport: ["S.i.MinPS"],
    ivapsMinimumExpiratoryPressure: ["S.i.MinEPAP"],
    ivapsMaximumExpiratoryPressure: ["S.i.MaxEPAP"],
    ivapsMaximumPressureSupport: ["S.i.MaxPS"],
    ivapsHeight: ["S.i.Height"],
    ivapsAlveolarMinuteVentilation: ["S.i.AlvMinVent"],
    ivapsRespiratoryRate: ["S.i.RespRate"],
    asvExpiratoryPressure: ["S.AV.EPAP"],
    asvMinimumPressureSupport: ["S.AV.MinPS"],
    asvMaximumPressureSupport: ["S.AV.MaxPS"],
    asvAutoMinimumExpiratoryPressure: ["S.AA.MinEPAP"],
    asvAutoMaximumExpiratoryPressure: ["S.AA.MaxEPAP"],
    asvAutoMinimumPressureSupport: ["S.AA.MinPS"],
    asvAutoMaximumPressureSupport: ["S.AA.MaxPS"],
    forHerMaximumPressure: ["S.AFH.MaxPress"],
    forHerMinimumPressure: ["S.AFH.MinPress"],
    autosetComfort: ["S.AS.Comfort"],
    eprType: ["S.EPR.EPRType"],
    /** Native numeric flag, including zero/unknown values; never coerced to boolean or generation-adjusted. */
    eprEnabled: ["S.EPR.EPREnable"],
    eprClinicalEnabled: ["S.EPR.ClinEnable"],
    /** Native ramp value/sentinel. Auto-ramp codes are not converted to durations or repaired. */
    rampTime: ["S.RampTime"],
    rampEnabled: ["S.RampEnable"],
    rampDownEnabled: ["S.RampDownEnable"],
    bilevelIbr: ["S.BL.IBR"],
    bilevelTargetRespiratoryRate: ["S.BL.TgtRR"],
    bilevelBackupRate: ["S.BL.BackupRate"],
    bilevelRespiratoryRate: ["S.BL.RespRate"],
    antibacterialFilter: ["S.ABFilter"],
    climateControl: ["S.ClimateControl"],
    mask: ["S.Mask"],
    patientAccess: ["S.PtAccess"],
    smartStart: ["S.SmartStart"],
    smartStop: ["S.SmartStop"],
    humidifierEnabled: ["S.HumEnable"],
    humidifierLevel: ["S.HumLevel"],
    temperatureEnabled: ["S.TempEnable"],
    temperature: ["S.Temp"],
    tube: ["S.Tube"],
    /** Exact S.* timing labels shared by several reference modes; no mode is selected from their presence. */
    sharedTimingEasyBreathe: ["S.EasyBreathe"],
    sharedTimingRiseEnable: ["S.RiseEnable"],
    sharedTimingRiseTime: ["S.RiseTime"],
    sharedTimingCycle: ["S.Cycle"],
    sharedTimingTrigger: ["S.Trigger"],
    sharedTimingTiMax: ["S.TiMax"],
    sharedTimingTiMin: ["S.TiMin"],
    /** Separate exact S.S.* fields; codes are not generation-adjusted or merged with S.* values. */
    sTimingEasyBreathe: ["S.S.EasyBreathe"],
    sTimingRiseEnable: ["S.S.RiseEnable"],
    sTimingRiseTime: ["S.S.RiseTime"],
    sTimingCycle: ["S.S.Cycle"],
    sTimingTrigger: ["S.S.Trigger"],
    sTimingTiMax: ["S.S.TiMax"],
    sTimingTiMin: ["S.S.TiMin"],
    vAutoTimingCycle: ["S.VA.Cycle"],
    vAutoTimingTrigger: ["S.VA.Trigger"],
    vAutoTimingTiMax: ["S.VA.TiMax"],
    vAutoTimingTiMin: ["S.VA.TiMin"]
  }
};
for (const group of Object.values(profiles)) {
  for (const labels of Object.values(group)) Object.freeze(labels);
  Object.freeze(group);
}
var resmedStrProfiles = Object.freeze(profiles);

// src/integrations/resmed/str.ts
function compile(header) {
  const groups = {
    mask: {},
    respiration: {},
    pressure: {},
    settings: {}
  };
  const labels = /* @__PURE__ */ new Map(), roles = /* @__PURE__ */ new Map();
  for (const group of Object.keys(resmedStrProfiles))
    for (const [role, aliases] of Object.entries(resmedStrProfiles[group]))
      for (const label of aliases) roles.set(label, { group, role });
  const unrecognized = [], occurrences = [];
  for (const signal of header.signals) {
    const indices = labels.get(signal.label) ?? [];
    occurrences.push(indices.length);
    indices.push(signal.index);
    labels.set(signal.label, indices);
    const selected = signal.annotation ? void 0 : roles.get(signal.label);
    if (selected)
      (groups[selected.group][selected.role] ??= []).push(signal.index);
    else unrecognized.push(signal.index);
  }
  return {
    schema: {
      groups,
      unrecognized,
      duplicateLabels: [...labels].filter(([, indices]) => indices.length > 1).map(([label, signalIndices]) => ({ label, signalIndices }))
    },
    occurrences
  };
}
function connectResmedStr(input, inputOptions, signal) {
  if (typeof inputOptions.open !== "function" || inputOptions.physical !== void 0 && typeof inputOptions.physical !== "boolean")
    throw new HealthImportError4("input");
  const source = createSource(inputOptions.source);
  if (source.transport !== "file") throw new HealthImportError4("input");
  const native = connectEdf(
    input,
    {
      ...inputOptions,
      parser: { ...inputOptions.parser },
      source,
      format: "edf"
    },
    signal
  );
  let compiled;
  const schema = () => {
    if (native.closed) native.metadata();
    return compiled ??= compile(native.metadata());
  };
  return Object.freeze({
    ready: native.ready,
    get closed() {
      return native.closed;
    },
    metadata: () => native.metadata(),
    container: () => native.container(),
    schema: () => structuredClone(schema().schema),
    async read() {
      const mapping = schema(), raw = await native.read(), record = raw.record;
      if (!record)
        return { source: raw.source, data: null, raw, done: raw.done };
      const channels = record.signals.map((block) => ({
        signal: raw.header.signals[block.signalIndex],
        labelOccurrence: mapping.occurrences[block.signalIndex],
        // The canonical parser has already enforced format:'edf' for this connection.
        digital: block.digital,
        ...block.physical ? { physical: block.physical } : {},
        raw: block.raw
      }));
      const fields = (group) => Object.fromEntries(
        Object.entries(mapping.schema.groups[group]).map(
          ([role, indices]) => [
            role,
            indices.map((index) => channels[index])
          ]
        )
      );
      const mask = fields("mask"), on = mask.on, off = mask.off;
      const alignment = !on || !off ? "missing" : on.length !== 1 || off.length !== 1 ? "ambiguous" : on[0].digital.length !== off[0].digital.length ? "different-sample-count" : "aligned";
      return {
        source: raw.source,
        raw,
        done: raw.done,
        data: {
          representation: "vendor-record-summary-not-waveform",
          recordIndex: record.index,
          clock: {
            startDate: raw.header.startDate,
            startTime: raw.header.startTime,
            recordDurationSeconds: raw.header.recordDurationSeconds,
            onsetSeconds: record.onsetSeconds,
            onsetSource: record.onsetSource,
            basis: "edf-local-calendar-and-recording-relative-seconds"
          },
          mask: {
            onOffReference: "raw-counts-referenced-to-unresolved-device-local-noon",
            fields: mask,
            alignment
          },
          summary: {
            respiration: fields("respiration"),
            pressure: fields("pressure")
          },
          settings: fields("settings"),
          unmapped: mapping.schema.unrecognized.map((index) => channels[index])
        }
      };
    },
    close: () => native.close()
  });
}
function resmedStrDevice(options) {
  const pinned = {
    ...options,
    source: createSource(options.source),
    parser: { ...options.parser },
    gzip: options.gzip === void 0 ? void 0 : { ...options.gzip }
  };
  const read = (c) => c.read();
  const summary = (r, group) => ({
    representation: "vendor-record-summary-not-waveform",
    recordIndex: r.data?.recordIndex ?? null,
    clock: r.data?.clock ?? null,
    fields: r.data?.summary[group] ?? {},
    done: r.done
  });
  const routes = {
    profile: {
      read,
      select: (r) => r.data
    },
    respiration: {
      read,
      select: (r) => summary(r, "respiration")
    },
    pressure: {
      read,
      select: (r) => summary(r, "pressure")
    }
  };
  return pullDevice({
    id: "resmed:str:selected-edf",
    transport: "file",
    connect: (input, signal) => connectResmedStr(input, pinned, signal),
    isDone: (r) => r.done,
    routes
  });
}

// src/integrations/resmed/calendar.ts
import { HealthImportError as HealthImportError5 } from "./binary.js";
function resmedCivilDay(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new HealthImportError5("format");
  const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7)), d = Number(date.slice(8, 10));
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0), days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (y < 1 || m < 1 || m > 12 || d < 1 || d > days[m - 1])
    throw new HealthImportError5("format");
  let ordinal = (y - 1) * 365 + Math.floor((y - 1) / 4) - Math.floor((y - 1) / 100) + Math.floor((y - 1) / 400) + d - 1;
  for (let i = 0; i < m - 1; i++) ordinal += days[i];
  return ordinal;
}
function resmedCivilSeconds(date, time) {
  const day = resmedCivilDay(date);
  if (typeof time !== "string" || !/^\d{2}:\d{2}:\d{2}$/.test(time))
    throw new HealthImportError5("format");
  const h = Number(time.slice(0, 2)), m = Number(time.slice(3, 5)), s = Number(time.slice(6, 8));
  if (h > 23 || m > 59 || s > 59) throw new HealthImportError5("format");
  return day * 86400 + h * 3600 + m * 60 + s;
}
function resmedPrintedDate(date) {
  return date.slice(8, 10) + "." + date.slice(5, 7) + "." + date.slice(2, 4);
}
function resmedHeaderCalendarComparison(item, header) {
  if (!item.filenameStart || !/^\d{2}\.\d{2}\.\d{2}$/.test(header.startDate) || !/^\d{2}\.\d{2}\.\d{2}$/.test(header.startTime))
    return "unresolved";
  return header.startDate === resmedPrintedDate(item.filenameStart.date) && header.startTime === item.filenameStart.time.replaceAll(":", ".") ? "same-printed-fields" : "different-printed-fields";
}

// src/integrations/resmed/sessions.ts
import {
  HealthImportError as HealthImportError6,
  importInteger as importInteger3,
  checkImportAbort as checkImportAbort3
} from "./binary.js";
import {
  connectEdf as connectEdf2
} from "./edf-device.js";
function reportedSerial(recording) {
  const values = [...recording.matchAll(/(?:^| )SRN=([^ ]*)/g)].map(
    (m) => m[1]
  );
  return {
    values,
    state: !values.length ? "missing" : values.length > 1 ? "ambiguous" : !values[0] ? "empty" : "present"
  };
}
var detailKinds = /* @__PURE__ */ new Set(["BRP", "TCV", "PLD", "SAD", "SA2", "EVE", "CSL"]);
async function collectResmedSessions(host, inputOptions) {
  if (inputOptions.paths !== void 0 && !Array.isArray(inputOptions.paths))
    throw new HealthImportError6("input");
  const o = {
    ...inputOptions,
    paths: inputOptions.paths ? [...inputOptions.paths] : void 0,
    parser: { ...inputOptions.parser },
    identification: { ...inputOptions.identification },
    gzip: inputOptions.gzip === void 0 ? void 0 : { ...inputOptions.gzip }
  };
  if (o.clock !== "shared-device-local-civil" || typeof o.strPath !== "string" || o.paths !== void 0 && !Array.isArray(inputOptions.paths) || o.identificationPath !== void 0 && o.identificationPath !== false && typeof o.identificationPath !== "string")
    throw new HealthImportError6("input");
  const origin = resmedCivilSeconds(o.strStartDate, "12:00:00"), firstDay = resmedCivilDay(o.strStartDate);
  const maxFiles = importInteger3(o.maxFiles ?? 1024, 1, 1e4), maxStrRecords = importInteger3(o.maxStrRecords ?? 366, 1, 4096), maxSlots = importInteger3(o.maxMaskSlots ?? 8192, 1, 65536), maxEvents = importInteger3(o.maxEventRecords ?? 4096, 1, 65536), maxNative = importInteger3(
    o.maxNativeBytes ?? 16 * 1024 ** 2,
    256,
    128 * 1024 ** 2
  ), maxAssociations = importInteger3(o.maxAssociations ?? 65536, 1, 1e6), maxComparisons = importInteger3(o.maxComparisons ?? 1e6, 1, 1e7), maxHeader = importInteger3(o.maxHeaderBytes ?? 128 * 1024, 256, 1024 ** 2), allowance = importInteger3(o.toleranceSeconds ?? 0, 0, 60), deadline = importInteger3(o.operationTimeoutMs ?? 3e4, 1, 3e5);
  if (maxHeader < 512) throw new HealthImportError6("capacity");
  const byPath = new Map(host.inventory.map((f) => [f.path, f])), strFile = byPath.get(o.strPath);
  if (!strFile || strFile.kind !== "STR" || !strFile.size)
    throw new HealthImportError6("input");
  const paths = o.paths ?? host.inventory.filter((f) => detailKinds.has(f.kind)).map((f) => f.path);
  if (paths.length > maxFiles) throw new HealthImportError6("capacity");
  if (new Set(paths).size !== paths.length || paths.some((p) => !byPath.has(p) || !detailKinds.has(byPath.get(p).kind)))
    throw new HealthImportError6("input");
  const identificationPath = o.identificationPath === false ? void 0 : o.identificationPath ?? host.inventory.find((f) => f.kind === "identification-json")?.path ?? host.inventory.find((f) => f.kind === "identification-tgt")?.path;
  if (identificationPath !== void 0 && !["identification-json", "identification-tgt"].includes(
    byPath.get(identificationPath)?.kind ?? ""
  ))
    throw new HealthImportError6("input");
  const life = new AbortController();
  let timedOut = false;
  const abort = () => life.abort();
  o.signal?.addEventListener("abort", abort, { once: true });
  if (o.signal?.aborted) abort();
  const until = performance.now() + deadline;
  const timer = setTimeout(() => {
    timedOut = true;
    life.abort();
  }, deadline);
  const check = () => {
    if (timedOut || performance.now() >= until) {
      timedOut = true;
      life.abort();
      throw new HealthImportError6("deadline");
    }
    checkImportAbort3(life.signal);
  };
  let nativeBytes = 0, eventRecords = 0, intervalChecks = 0, segmentsCount = 0, links = 0;
  const charge = (bytes) => {
    if (!Number.isSafeInteger(bytes) || bytes < 0 || nativeBytes + bytes > maxNative)
      throw new HealthImportError6("capacity");
    nativeBytes += bytes;
  };
  const parser = {
    ...o.parser,
    maxSignals: Math.min(
      o.parser?.maxSignals ?? 512,
      Math.max(1, Math.floor(maxHeader / 256) - 1)
    )
  };
  const shared = {
    parser,
    physical: false,
    timeoutMs: o.timeoutMs,
    closeTimeoutMs: o.closeTimeoutMs
  };
  const gzipFor = (file) => {
    if (file.compression !== "gzip") return void 0;
    const remaining = maxNative - nativeBytes - file.size;
    if (remaining < 1) throw new HealthImportError6("capacity");
    return {
      ...o.gzip,
      maxCompressedBytes: Math.min(
        o.gzip?.maxCompressedBytes ?? 16 * 1024 ** 2,
        maxNative - nativeBytes
      ),
      maxDecodedBytes: Math.min(
        o.gzip?.maxDecodedBytes ?? 64 * 1024 ** 2,
        remaining
      )
    };
  };
  const chargeContainer = (container) => {
    if (container.metadata.kind === "gzip")
      charge(
        container.metadata.compressedBytes + container.metadata.decodedBytes
      );
  };
  try {
    check();
    let identification = null;
    if (identificationPath !== void 0) {
      const ident = byPath.get(identificationPath);
      if (ident.size * 2 > maxNative) throw new HealthImportError6("capacity");
      identification = await host.identification(identificationPath, {
        ...o.identification,
        signal: life.signal,
        timeoutMs: o.timeoutMs,
        closeTimeoutMs: o.closeTimeoutMs
      });
      charge(identification.data.raw.length * 2);
      check();
      if (!identification.complete) throw new HealthImportError6("input");
    }
    const strSource = host.sourceFor(o.strPath), str = connectResmedStr(
      void 0,
      {
        ...shared,
        source: strSource,
        gzip: gzipFor(strFile),
        open: (_, signal) => host.open(o.strPath, true, maxHeader, signal),
        fromRecord: o.fromRecord,
        toRecord: o.toRecord
      },
      life.signal
    );
    let header, close, container;
    const records = [];
    try {
      await str.ready;
      check();
      header = str.metadata();
      container = str.container();
      chargeContainer(container);
      const from = importInteger3(o.fromRecord ?? 0, 0, header.records), to = importInteger3(o.toRecord ?? header.records, from, header.records);
      if (to - from > maxStrRecords) throw new HealthImportError6("capacity");
      charge(
        header.headerBytes + (to - from) * (header.headerBytes + header.recordBytes * 2)
      );
      let done = false;
      while (!done) {
        check();
        const r = await str.read();
        if (r.data) records.push(r);
        done = r.done;
      }
    } finally {
      close = await str.close();
    }
    check();
    const serial = reportedSerial(header.recording);
    const clockIssue = header.recordDurationSeconds !== 86400 || header.continuity === "discontinuous" ? "non-daily-or-discontinuous" : header.startDate !== resmedPrintedDate(o.strStartDate) || header.startTime !== "12.00.00" ? "header-date-or-noon-conflict" : records.some(
      (r) => r.raw.record.onsetSeconds !== r.data.recordIndex * 86400
    ) ? "record-day-onset-conflict" : null;
    if (firstDay + header.records - 1 > resmedCivilDay("9999-12-31"))
      throw new HealthImportError6("format");
    const sessions = [], maskSlots = [], unresolvedStrRecords = [];
    for (const r of records) {
      check();
      const d = r.data;
      if (d.mask.alignment !== "aligned") {
        unresolvedStrRecords.push({
          recordIndex: d.recordIndex,
          reason: d.mask.alignment
        });
        continue;
      }
      const on = d.mask.fields.on[0].digital, off = d.mask.fields.off[0].digital;
      if (maskSlots.length + on.length > maxSlots)
        throw new HealthImportError6("capacity");
      for (let slot = 0; slot < on.length; slot++) {
        if ((slot & 63) === 0) check();
        const a = on[slot], b = off[slot], state = a < 0 || b < 0 ? "negative-sentinel" : a > 1440 || b > 1440 ? "out-of-range" : a === 0 || b === 0 ? "zero-boundary-unresolved" : a >= b ? "nonpositive-span" : "closed";
        const id = state === "closed" && !clockIssue ? JSON.stringify([o.strPath, d.recordIndex, slot]) : null;
        maskSlots.push({
          recordIndex: d.recordIndex,
          slotIndex: slot,
          onMinute: a,
          offMinute: b,
          state,
          sessionId: id
        });
        if (id)
          sessions.push({
            id,
            strRecordIndex: d.recordIndex,
            slotIndex: slot,
            onMinute: a,
            offMinute: b,
            startSeconds: d.recordIndex * 86400 + a * 60,
            endSeconds: d.recordIndex * 86400 + b * 60,
            overlappingStrWindow: false,
            files: []
          });
      }
    }
    const sorted = [...sessions].sort(
      (a, b) => a.startSeconds - b.startSeconds || a.endSeconds - b.endSeconds
    );
    let greatest;
    const prefixEnds = [];
    for (const w of sorted) {
      if (greatest && w.startSeconds < greatest.endSeconds) {
        w.overlappingStrWindow = true;
        greatest.overlappingStrWindow = true;
      }
      if (!greatest || w.endSeconds > greatest.endSeconds) greatest = w;
      prefixEnds.push(greatest.endSeconds + allowance);
    }
    const windowsById = new Map(sessions.map((s) => [s.id, s]));
    const match = (start, end) => {
      check();
      if (!Number.isFinite(start) || !Number.isFinite(end) || end < start)
        throw new HealthImportError6("format");
      if (++segmentsCount > maxAssociations)
        throw new HealthImportError6("capacity");
      let low = 0, high = sorted.length;
      while (low < high) {
        const mid = low + high >>> 1;
        if (prefixEnds[mid] <= start) low = mid + 1;
        else high = mid;
      }
      const candidates = [];
      const point = start === end;
      for (let i = low; i < sorted.length; i++) {
        if ((intervalChecks & 255) === 0) check();
        if (++intervalChecks > maxComparisons)
          throw new HealthImportError6("capacity");
        const w2 = sorted[i];
        if (point ? w2.startSeconds - allowance > start : w2.startSeconds - allowance >= end)
          break;
        if (w2.endSeconds + allowance > start && (point ? w2.startSeconds - allowance <= start : w2.startSeconds - allowance < end)) {
          if (++links > maxAssociations)
            throw new HealthImportError6("capacity");
          candidates.push(w2);
        }
      }
      if (!candidates.length) return { status: "unmatched", sessionIds: [] };
      if (candidates.length > 1 || candidates[0].overlappingStrWindow)
        return { status: "ambiguous", sessionIds: candidates.map((w2) => w2.id) };
      const w = candidates[0];
      return {
        status: start >= w.startSeconds - allowance && end <= w.endSeconds + allowance ? "associated" : "overlap-only",
        sessionIds: [w.id]
      };
    };
    const files = [];
    const expected = identification?.data.reported.serialNumber;
    const strIdentityValid = serial.state === "present" && (!identification || expected?.state === "present" && !!expected.value && expected.value === serial.values[0]);
    let complete = !close.forced;
    if (complete)
      for (const name of paths) {
        check();
        const file = byPath.get(name), source = host.sourceFor(name);
        if (!file.size) {
          files.push({
            file,
            source,
            header: null,
            container: null,
            reportedSerial: null,
            filenameHeaderCalendar: "unresolved",
            status: "blocked",
            issue: "empty-file",
            segments: [],
            records: [],
            close: null
          });
          continue;
        }
        const events = file.kind === "EVE" || file.kind === "CSL";
        const c = connectEdf2(
          void 0,
          {
            ...shared,
            source,
            gzip: gzipFor(file),
            format: "edf",
            open: (_, signal) => host.open(name, events, maxHeader, signal)
          },
          life.signal
        );
        let h, fileContainer, receipt, issue = null, comparison = "unresolved", reported = null;
        const native = [], segments = [];
        try {
          await c.ready;
          check();
          h = c.metadata();
          fileContainer = c.container();
          chargeContainer(fileContainer);
          charge(h.headerBytes);
          comparison = resmedHeaderCalendarComparison(file, h);
          reported = reportedSerial(h.recording);
          if (comparison !== "same-printed-fields")
            issue = comparison === "different-printed-fields" ? "header-calendar-conflict" : "header-calendar-unresolved";
          else if (clockIssue) issue = "str-clock-unresolved";
          else if (!strIdentityValid)
            issue = serial.state === "present" && expected?.state === "present" && !!expected.value ? "serial-conflict" : "serial-unresolved";
          else if (reported.state !== "present") issue = "serial-unresolved";
          else if (reported.values[0] !== serial.values[0])
            issue = "serial-conflict";
          else if (!h.records) issue = "no-records";
          else if (!events && h.continuity === "discontinuous")
            issue = "discontinuous-numeric-recording";
          else if (events && !h.signals.some((s) => s.annotation))
            issue = "annotation-channel-missing";
          if (!issue) {
            const start = resmedCivilSeconds(
              file.filenameStart.date,
              file.filenameStart.time
            ) - origin;
            if (!events) {
              const end = start + h.records * h.recordDurationSeconds;
              segments.push({
                kind: "recording",
                startSeconds: start,
                endSeconds: end,
                ...match(start, end)
              });
            } else {
              if (eventRecords + h.records > maxEvents)
                throw new HealthImportError6("capacity");
              eventRecords += h.records;
              charge(h.records * (h.headerBytes + h.recordBytes * 2));
              let done = false;
              while (!done) {
                check();
                const r = await c.read();
                done = r.done;
                if (!r.record) continue;
                native.push(r);
                for (const block of r.record.signals)
                  for (const [annotationIndex, a] of (block.annotations ?? []).entries())
                    if (a.texts.some((t) => t !== "")) {
                      const at = start + a.onsetSeconds, end = at + (a.durationSeconds ?? 0);
                      segments.push({
                        kind: "annotation",
                        recordIndex: r.record.index,
                        signalIndex: block.signalIndex,
                        annotationIndex,
                        startSeconds: at,
                        endSeconds: end,
                        ...match(at, end)
                      });
                    }
              }
            }
          }
        } finally {
          receipt = await c.close();
        }
        check();
        if (receipt.forced) {
          issue = "cleanup-unacknowledged";
          segments.length = 0;
          complete = false;
        }
        const good = segments.filter((s) => s.status === "associated"), windowIds = new Set(good.flatMap((s) => s.sessionIds));
        const status = issue ? "blocked" : segments.some((s) => s.status === "ambiguous") ? "ambiguous" : good.length === segments.length && good.length ? windowIds.size > 1 ? "partitioned" : "associated" : good.length ? "partial" : segments.some((s) => s.status === "overlap-only") ? "partial" : "unmatched";
        files.push({
          file,
          source,
          header: h,
          container: fileContainer,
          reportedSerial: reported,
          filenameHeaderCalendar: comparison,
          status,
          issue,
          segments,
          records: native,
          close: receipt
        });
        for (const id of windowIds) {
          const w = windowsById.get(id);
          if (!w.files.includes(name)) w.files.push(name);
        }
        if (!complete) break;
      }
    const recordingOverlaps = [];
    for (const kind of ["BRP", "TCV", "PLD", "SAD", "SA2"]) {
      check();
      const candidates = files.filter(
        (f) => f.file.kind === kind && f.segments[0]?.kind === "recording"
      ).sort(
        (a, b) => a.segments[0].startSeconds - b.segments[0].startSeconds
      );
      for (let i = 0; i < candidates.length; i++)
        for (let j = i + 1; j < candidates.length; j++) {
          check();
          if (++intervalChecks > maxComparisons)
            throw new HealthImportError6("capacity");
          const a = candidates[i], b = candidates[j], start = b.segments[0].startSeconds, end = Math.min(a.segments[0].endSeconds, b.segments[0].endSeconds);
          if (start >= a.segments[0].endSeconds) break;
          if (start < end) {
            if (++links > maxAssociations)
              throw new HealthImportError6("capacity");
            recordingOverlaps.push({
              kind,
              firstPath: a.file.path,
              secondPath: b.file.path,
              startSeconds: start,
              endSeconds: end
            });
          }
        }
    }
    check();
    return {
      kind: "resmed-session-report",
      source: createSource(host.source),
      clock: {
        model: "host-declared-shared-device-local-civil",
        origin: { date: o.strStartDate, time: "12:00:00" },
        unit: "s",
        toleranceSeconds: allowance
      },
      str: {
        file: strFile,
        source: strSource,
        header,
        container,
        reportedSerial: serial,
        records,
        close,
        clockIssue
      },
      identification,
      unresolvedStrRecords,
      maskSlots,
      sessions,
      recordingOverlaps,
      files,
      complete,
      allFilesAssociated: complete && recordingOverlaps.length === 0 && files.length > 0 && files.length === paths.length && files.every(
        (f) => f.status === "associated" || f.status === "partitioned"
      ),
      counts: { nativeBytes, intervalChecks, segments: segmentsCount, links }
    };
  } catch (error) {
    if (timedOut) throw new HealthImportError6("deadline");
    throw error;
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", abort);
  }
}
function resmedSessionsDevice(options) {
  const source = createSource(options.source), load = options.load;
  if (source.transport !== "file" || typeof load !== "function")
    throw new HealthImportError6("input");
  const routes = {
    profile: {
      read: async (c) => c.reading,
      select: (r) => r
    }
  };
  return pullDevice({
    id: "resmed:sessions:selected-card",
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (_, signal) => {
      const reading = await load(signal);
      checkImportAbort3(signal);
      if (!reading.complete || reading.str.close.forced || reading.identification !== null && (!reading.identification.complete || reading.identification.close.forced) || reading.files.some((f) => f.close?.forced) || Object.keys(source).some(
        (k) => source[k] !== reading.source[k]
      ))
        throw new HealthImportError6("input");
      let closed = false;
      return {
        reading,
        get closed() {
          return closed;
        },
        metadata: () => reading,
        async close() {
          closed = true;
        }
      };
    }
  });
}

// src/integrations/resmed/sidecar.ts
import {
  binaryFile as binaryFile2,
  fileBytes as fileBytes2,
  importInteger as importInteger4,
  HealthImportError as HealthImportError7,
  checkImportAbort as checkImportAbort4
} from "./binary.js";
async function loadResmedChecksum(open, options) {
  const max = importInteger4(options.maxBytes ?? 65536, 1, 1024 ** 2), signal = options.signal ?? new AbortController().signal;
  const session = createOwnedFileSession(
    void 0,
    {
      open: (_, s) => open(s),
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (input, s) => {
        const source = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile2(input) : input;
        if (!source || !Number.isSafeInteger(source.size) || source.size < 1)
          throw new HealthImportError7("input");
        if (source.size > max) throw new HealthImportError7("capacity");
        const raw2 = await fileBytes2(source, 0, source.size, s);
        return raw2.constructor === Uint8Array ? raw2 : new Uint8Array(raw2);
      }
    },
    signal
  );
  let raw;
  try {
    await session.ready;
    raw = session.state();
  } finally {
    await session.close();
  }
  checkImportAbort4(signal);
  const close = await session.close();
  return { raw, close };
}

// src/integrations/resmed/card.ts
var details = /* @__PURE__ */ new Set([
  "BRP",
  "TCV",
  "PLD",
  "SAD",
  "SA2",
  "EVE",
  "CSL",
  "AEV"
]);
function calendar(date, time) {
  resmedCivilSeconds(
    date.slice(0, 4) + "-" + date.slice(4, 6) + "-" + date.slice(6, 8),
    time.slice(0, 2) + ":" + time.slice(2, 4) + ":" + time.slice(4, 6)
  );
  return Object.freeze({
    date: date.slice(0, 4) + "-" + date.slice(4, 6) + "-" + date.slice(6, 8),
    time: time.slice(0, 2) + ":" + time.slice(2, 4) + ":" + time.slice(4, 6),
    clock: "filename-local-no-timezone"
  });
}
function path(value, max) {
  if (typeof value !== "string" || !value.length || utf8Length3(value) > max || /[\x00-\x1f\x7f\\:"<>|?*]/.test(value) || value.startsWith("/"))
    throw new HealthImportError8("input");
  const parts = value.split("/");
  if (parts.length > 64 || parts.some(
    (p) => !p || p === "." || p === ".." || p.endsWith(".") || p.endsWith(" ") || utf8Length3(p) > 255
  ))
    throw new HealthImportError8("input");
  return value;
}
function classify(name, size) {
  if (/\.edf\.gz$/i.test(name)) {
    const plain = classify(name.slice(0, -3), size);
    if (details.has(plain.kind) || plain.kind === "STR")
      return Object.freeze({ ...plain, path: name, compression: "gzip" });
  }
  const base = {
    path: name,
    size,
    availability: size ? "present" : "empty",
    compression: "none"
  };
  const match = /^(DATALOG\/(?:\d{8}\/)?)(\d{8})_(\d{6})_(BRP|TCV|PLD|SAD|SA2|EVE|CSL|AEV)\.(edf|crc)$/i.exec(
    name
  );
  if (match) {
    const filenameStart = calendar(match[2], match[3]), folder = match[1].split("/")[1];
    if (folder) calendar(folder, "000000");
    const groupId = match[1] + match[2] + "_" + match[3], kind = match[4].toUpperCase();
    return Object.freeze({
      ...base,
      kind: match[5].toLowerCase() === "crc" ? "checksum" : kind,
      groupId,
      filenameStart,
      ...folder ? {
        folderDate: folder.slice(0, 4) + "-" + folder.slice(4, 6) + "-" + folder.slice(6, 8)
      } : {},
      ...match[5].toLowerCase() === "crc" ? {
        checksumCandidates: Object.freeze([
          name.slice(0, -3) + "edf",
          name.slice(0, -3) + "edf.gz"
        ])
      } : {}
    });
  }
  if (/^STR\.edf$/i.test(name) || /^(?:STR_Backup\/)?STR_\d{8}\.edf$/i.test(name))
    return Object.freeze({ ...base, kind: "STR" });
  if (/^STR\.crc$/i.test(name))
    return Object.freeze({
      ...base,
      kind: "checksum",
      checksumCandidates: Object.freeze([
        name.slice(0, -3) + "edf",
        name.slice(0, -3) + "edf.gz"
      ])
    });
  if (/^Identification\.crc$/i.test(name))
    return Object.freeze({
      ...base,
      kind: "checksum",
      checksumCandidates: Object.freeze([
        name.slice(0, -3) + "json",
        name.slice(0, -3) + "tgt"
      ])
    });
  if (/^Identification\.json$/i.test(name))
    return Object.freeze({ ...base, kind: "identification-json" });
  if (/^Identification\.tgt$/i.test(name))
    return Object.freeze({ ...base, kind: "identification-tgt" });
  return Object.freeze({ ...base, kind: "unknown" });
}
function sourceSize(input) {
  return input instanceof Uint8Array ? input.byteLength : input?.size;
}
function boundedHeader(input, size, max) {
  let source;
  if (input instanceof Uint8Array) {
    if (!(input.buffer instanceof ArrayBuffer))
      throw new HealthImportError8("input");
    source = {
      size,
      async read(offset, length, signal) {
        checkImportAbort5(signal);
        return input.slice(offset, offset + length);
      }
    };
  } else
    source = typeof Blob !== "undefined" && input instanceof Blob ? binaryFile3(input) : input;
  if (!source || typeof source.read !== "function")
    throw new HealthImportError8("input");
  return {
    size,
    read(offset, length, signal) {
      importInteger5(offset, 0, size);
      importInteger5(length, 0, size - offset);
      if (offset + length > max) throw new HealthImportError8("capacity");
      return fileBytes3(source, offset, length, signal);
    }
  };
}
function createResmedCard(input, options) {
  const source = createSource(options.source);
  if (source.transport !== "file") throw new HealthImportError8("input");
  const maxFiles = importInteger5(options.maxFiles ?? 1e4, 1, 1e5), maxPath = importInteger5(options.maxPathBytes ?? 512, 32, 4096), maxTotal = importInteger5(
    options.maxTotalBytes ?? 64 * 1024 ** 3,
    1,
    2 ** 48
  ), maxFile = importInteger5(
    options.maxFileBytes ?? 8 * 1024 ** 3,
    1,
    Number.MAX_SAFE_INTEGER
  );
  if (!Array.isArray(input) || input.length > maxFiles)
    throw new HealthImportError8("capacity");
  const prefix = options.rootPrefix === void 0 ? "" : path(options.rootPrefix, maxPath) + "/", entries = /* @__PURE__ */ new Map(), folded = /* @__PURE__ */ new Set(), groups = /* @__PURE__ */ new Map();
  let totalBytes = 0;
  for (const file of input) {
    if (!file || typeof file.open !== "function")
      throw new HealthImportError8("input");
    const rawPath = path(file.path, maxPath);
    if (prefix && !rawPath.startsWith(prefix))
      throw new HealthImportError8("input");
    const relative = path(rawPath.slice(prefix.length), maxPath), key = relative.toLowerCase();
    if (folded.has(key)) throw new HealthImportError8("input");
    folded.add(key);
    const size = importInteger5(file.size, 0, maxFile);
    totalBytes += size;
    if (!Number.isSafeInteger(totalBytes) || totalBytes > maxTotal)
      throw new HealthImportError8("capacity");
    const item = classify(relative, size);
    entries.set(relative, { item, open: file.open });
    if (item.groupId) {
      const k = item.groupId.toLowerCase();
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(item);
    }
  }
  const inventory = Object.freeze(
    [...entries.values()].map((e) => e.item).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  );
  const recordingGroups = Object.freeze(
    [...groups.values()].map(
      (files) => Object.freeze({
        id: files[0].groupId,
        association: "same-folder-and-filename-stamp-only",
        filenameStart: files[0].filenameStart,
        files: Object.freeze(
          files.sort(
            (a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0
          )
        )
      })
    ).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
  const leases = /* @__PURE__ */ new Set();
  function selected(name) {
    const file = entries.get(name);
    if (!file || !file.item.size) throw new HealthImportError8("input");
    return file;
  }
  function open(file, maxHeader) {
    return async (_input, signal) => {
      checkImportAbort5(signal);
      if (leases.has(file.item.path)) throw new HealthImportError8("input");
      leases.add(file.item.path);
      let owned, closing;
      const close = () => closing ??= Promise.resolve().then(async () => {
        const receipt = await owned?.close?.();
        if (receipt && typeof receipt === "object" && "forced" in receipt && receipt.forced !== false)
          throw new Error("Unacknowledged cleanup");
        leases.delete(file.item.path);
      });
      try {
        owned = await file.open(signal);
        if (!owned || !("input" in owned) || owned.close !== void 0 && typeof owned.close !== "function")
          throw new HealthImportError8("input");
        if (sourceSize(owned.input) !== file.item.size)
          throw new HealthImportError8("format");
        return {
          input: maxHeader === void 0 || file.item.compression === "gzip" ? owned.input : boundedHeader(owned.input, file.item.size, maxHeader),
          close
        };
      } catch (error) {
        if (owned && typeof owned.close === "function") await close();
        else if (!owned || owned.close === void 0)
          leases.delete(file.item.path);
        throw error instanceof HealthImportError8 ? error : new HealthImportError8("input");
      }
    };
  }
  const fileSource = (name) => createSource({
    ...source,
    connectionId: JSON.stringify([source.connectionId, name])
  });
  function identificationFile(name, maxBytes = 1048576) {
    importInteger5(maxBytes, 1, 16777216);
    const chosen = name ?? inventory.find((f) => f.kind === "identification-json")?.path ?? inventory.find((f) => f.kind === "identification-tgt")?.path;
    if (!chosen) throw new HealthImportError8("unsupported");
    const file = selected(chosen);
    if (!["identification-json", "identification-tgt"].includes(file.item.kind))
      throw new HealthImportError8("unsupported");
    if (file.item.size > maxBytes) throw new HealthImportError8("capacity");
    return {
      file,
      kind: file.item.kind === "identification-json" ? "json" : "tgt"
    };
  }
  async function inspect(name, inspection = {}) {
    const file = selected(name);
    if (!details.has(file.item.kind) && file.item.kind !== "STR")
      throw new HealthImportError8("unsupported");
    const maxHeader = importInteger5(
      inspection.maxHeaderBytes ?? 128 * 1024,
      256,
      1024 ** 2
    ), signal = inspection.signal ?? new AbortController().signal;
    const connection = connectEdf3(
      void 0,
      {
        source: fileSource(name),
        open: open(file, maxHeader),
        format: "edf",
        timeoutMs: inspection.timeoutMs,
        closeTimeoutMs: inspection.closeTimeoutMs,
        parser: {
          ...inspection.parser,
          maxSignals: Math.min(
            inspection.parser?.maxSignals ?? 512,
            Math.max(1, Math.floor(maxHeader / 256) - 1)
          )
        },
        gzip: file.item.compression === "gzip" ? inspection.gzip ?? {} : void 0
      },
      signal
    );
    let header;
    try {
      await connection.ready;
      header = connection.metadata();
    } catch (error) {
      await connection.close();
      throw error;
    }
    const container = connection.container(), close = await connection.close(), nominalRecordedSeconds = header.records * header.recordDurationSeconds;
    if (!Number.isFinite(nominalRecordedSeconds))
      throw new HealthImportError8("format");
    return {
      file: file.item,
      header,
      container,
      filenameHeaderCalendar: resmedHeaderCalendarComparison(file.item, header),
      nominalRecordedSeconds,
      close
    };
  }
  async function identification(name, inspection = {}) {
    const { file, kind } = identificationFile(name, inspection.maxBytes);
    return {
      file: file.item,
      ...await loadResmedIdentification(
        kind,
        void 0,
        { ...inspection, source: fileSource(file.item.path), open: open(file) },
        inspection.signal ?? new AbortController().signal
      )
    };
  }
  const sessionHost = {
    source,
    inventory,
    sourceFor: fileSource,
    open: (name, payload, maxHeader, signal) => open(selected(name), payload ? void 0 : maxHeader)(void 0, signal),
    identification
  };
  const sessions = (settings2) => collectResmedSessions(sessionHost, settings2);
  return Object.freeze({
    source,
    inventory,
    groups: recordingGroups,
    totalBytes,
    inspect,
    /** Bounded sequential STR/identity/detail evidence. Requires an explicit full-date anchor and shared civil-clock declaration. */
    sessions,
    /** Same finite evidence as getProfile();host pins every path/clock option before remote setup. Cleanup must acknowledge before readiness. */
    sessionsDevice(settings2) {
      const pinned = {
        ...settings2,
        paths: settings2.paths === void 0 ? void 0 : [...settings2.paths],
        parser: { ...settings2.parser },
        identification: { ...settings2.identification },
        gzip: settings2.gzip === void 0 ? void 0 : { ...settings2.gzip }
      };
      return resmedSessionsDevice({
        source,
        load: (signal) => sessions({ ...pinned, signal })
      });
    },
    identification,
    /** Bounded original .crc bytes. Verification remains explicitly unknown;filename companions are not checksum/ownership proof. */
    async checksum(name, settings2 = {}) {
      const file = selected(name), max = importInteger5(settings2.maxBytes ?? 65536, 1, 1024 ** 2);
      if (file.item.kind !== "checksum")
        throw new HealthImportError8("unsupported");
      if (file.item.size > max) throw new HealthImportError8("capacity");
      const read = await loadResmedChecksum(
        (signal) => open(file)(void 0, signal),
        { ...settings2, maxBytes: max }
      );
      const keys = new Set(
        file.item.checksumCandidates.map((p) => p.toLowerCase())
      );
      return {
        file: file.item,
        source: fileSource(name),
        data: {
          kind: "resmed-checksum-sidecar",
          verification: "unverified-vendor-format",
          raw: read.raw
        },
        companions: inventory.filter((f) => keys.has(f.path.toLowerCase())),
        close: read.close,
        complete: !read.close.forced
      };
    },
    /** Same indexed file/source/lease,finite getProfile(); requires acknowledged native close before common readiness. */
    identificationDevice(name, settings2 = {}) {
      const { file, kind } = identificationFile(name, settings2.maxBytes);
      return resmedIdentificationDevice(kind, {
        ...settings2,
        source: fileSource(file.item.path),
        open: open(file)
      });
    },
    /** Explicit STR/backup path; no newest-file guess or backup merging. Shares the card's pinned source and exclusive native-close lease. */
    strDevice(name, settings2 = {}) {
      const file = selected(name);
      if (file.item.kind !== "STR") throw new HealthImportError8("input");
      return resmedStrDevice({
        ...settings2,
        gzip: file.item.compression === "gzip" ? settings2.gzip ?? {} : void 0,
        source: fileSource(name),
        open: open(file)
      });
    },
    /** Sequential header-only evidence for one filename group. Stops after failed/forced cleanup;never opens the next file while native cleanup is unresolved. */
    async inspectGroup(id, inspection = {}) {
      const group = recordingGroups.find((g) => g.id === id);
      if (!group) throw new HealthImportError8("input");
      const configuration = { ...inspection, parser: { ...inspection.parser } };
      const files = [];
      for (const file of group.files) {
        if (file.kind === "checksum" || !file.size) continue;
        const result = await inspect(file.path, configuration);
        files.push(result);
        if (result.close.forced) break;
      }
      return {
        group,
        files,
        association: "filename-group-with-independent-header-evidence",
        complete: files.length > 0 && files.length === group.files.filter((f) => f.kind !== "checksum" && !!f.size).length && files.every((f) => !f.close.forced)
      };
    },
    /** Familiar typed getter handle over an exact indexed file;kind is checked against its filename profile. */
    device(name, kind, channels, settings2 = {}) {
      const file = selected(name);
      if (file.item.kind !== kind) throw new HealthImportError8("input");
      return resmedEdfDevice(kind, channels, {
        ...settings2,
        gzip: file.item.compression === "gzip" ? settings2.gzip ?? {} : void 0,
        source: fileSource(name),
        open: open(file)
      });
    }
  });
}
export {
  connectResmedStr,
  createResmedCard,
  readResmedIdentification,
  resmedEdfDevice,
  resmedEdfProfiles,
  resmedIdentificationDevice,
  resmedSessionsDevice,
  resmedStrDevice,
  resmedStrProfiles
};
