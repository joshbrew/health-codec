import { isAbsolute, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { createSource } from "health-codec";
import {
  brainAccessSdkSourceDevice,
  validateBrainAccessSdkMetadata,
  snapshotBrainAccessSdkChunk,
} from "health-codec/local/brainaccess/sdk";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
export class BrainAccessNativeError extends Error {
  constructor(code, nativeStatus) {
    super(`BrainAccess native: ${code}`);
    this.name = "BrainAccessNativeError";
    this.code = code;
    if (nativeStatus !== undefined) this.nativeStatus = nativeStatus;
  }
}
const E = BrainAccessNativeError,
  leases = new Set();
function object(v, keys) {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const out = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new E("input");
    out[k] = d.value;
  }
  return out;
}
const integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new E("input");
  return v;
};
function text(v, max = 4096) {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new E("input");
  return v;
}
function absolute(v) {
  text(v);
  if (!isAbsolute(v)) throw new E("input");
  return normalize(v);
}
function source(v) {
  const s = object(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    text(s[k], 256);
  if (s.transport !== "native") throw new E("input");
  return createSource(s);
}
function dense(v, min, max) {
  if (
    !Array.isArray(v) ||
    Object.getPrototypeOf(v) !== Array.prototype ||
    v.length < min ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new E("input");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) throw new E("input");
    return d.value;
  });
}
function pin(input, operation) {
  const base = [
    "pythonExecutable",
    "libraryPath",
    "bridgePath",
    "timeoutMs",
    "closeTimeoutMs",
    "transitionTimeoutMs",
    "leaseMs",
    "signal",
    "maxDevices",
  ];
  const keys =
    operation === "init"
      ? [
          ...base,
          "source",
          "deviceName",
          "expectedSerial",
          "channels",
          "sampleRateHz",
          "maxBufferedChunks",
          "maxBufferedBytes",
          "maxChunkBytes",
          "maxSamples",
          "maxValues",
          "logPath",
          "controls",
          "coreConfig",
          "impedanceMode",
        ]
      : operation === "inspectDevice"
        ? [...base, "deviceName"]
        : base;
  const v = object(input, keys);
  const o = {
    pythonExecutable: absolute(v.pythonExecutable),
    libraryPath: absolute(v.libraryPath),
    ...(v.bridgePath === undefined
      ? {}
      : { bridgePath: absolute(v.bridgePath) }),
    timeoutMs: integer(v.timeoutMs ?? 30000, 1, 120000),
    closeTimeoutMs: integer(v.closeTimeoutMs ?? 15000, 501, 30000),
    transitionTimeoutMs: integer(v.transitionTimeoutMs ?? 5000, 1, 120000),
    leaseMs: integer(v.leaseMs ?? 30000, 1000, 60000),
    maxDevices: integer(v.maxDevices ?? 64, 1, 256),
    maxBufferedChunks: 256,
    maxBufferedBytes: 8388608,
    maxChunkBytes: 1048576,
    maxSamples: 4096,
    maxValues: 262144,
  };
  if (v.signal !== undefined && !(v.signal instanceof AbortSignal))
    throw new E("input");
  if (v.signal) o.signal = v.signal;
  if (operation === "inspectDevice") {
    o.deviceName = text(v.deviceName, 256);
    if (!/^[\x20-\x7e]+$/.test(o.deviceName)) throw new E("input");
  }
  if (operation === "init") {
    o.source = source(v.source);
    o.deviceName = text(v.deviceName, 256);
    if (!/^[\x20-\x7e]+$/.test(o.deviceName)) throw new E("input");
    if (
      typeof v.expectedSerial !== "bigint" ||
      v.expectedSerial < 0n ||
      v.expectedSerial > 18446744073709551615n
    )
      throw new E("input");
    o.expectedSerial = v.expectedSerial;
    const ids = new Set();
    o.channels = Object.freeze(
      dense(v.channels, 1, 256).map((raw) => {
        const c = object(raw, [
            "channelId",
            "label",
            "enabled",
            "gain",
            "bias",
          ]),
          id = integer(c.channelId, 0, 65535);
        if (ids.has(id)) throw new E("input");
        ids.add(id);
        if (c.enabled !== undefined && typeof c.enabled !== "boolean")
          throw new E("input");
        if (c.gain !== undefined && ![1, 2, 4, 6, 8, 12].includes(c.gain))
          throw new E("input");
        if (c.bias !== undefined && (c.bias !== true || c.enabled === false))
          throw new E("input");
        return Object.freeze({
          channelId: id,
          label: text(c.label, 256),
          ...(c.enabled === undefined ? {} : { enabled: c.enabled }),
          ...(c.gain === undefined ? {} : { gain: c.gain }),
          ...(c.bias === undefined ? {} : { bias: c.bias }),
        });
      }),
    );
    o.sampleRateHz = v.sampleRateHz ?? 250;
    if (![250, 500, 1000, 2000, 4000, 8000, 16000].includes(o.sampleRateHz))
      throw new E("input");
    o.impedanceMode = v.impedanceMode ?? "off";
    if (!["off", "hz7_8", "hz31_2", "sampleRateDiv4"].includes(o.impedanceMode))
      throw new E("input");
    const biases = o.channels.filter((c) => c.bias).length;
    if (biases > 1 || (o.impedanceMode !== "off" && biases !== 1))
      throw new E("input");
    o.controls = Object.freeze(
      dense(v.controls ?? [], 0, 4).map((c) => {
        if (!["annotate", "clearAnnotations", "charging", "stream"].includes(c))
          throw new E("input");
        return c;
      }),
    );
    if (new Set(o.controls).size !== o.controls.length) throw new E("input");
    if (v.coreConfig !== undefined) {
      const cfg = object(v.coreConfig, [
        "logBufferSize",
        "logPath",
        "logLevel",
        "appendLogs",
        "timestampsEnabled",
        "autoflush",
        "threadIdsEnabled",
        "chunkSize",
        "enableLogs",
        "adapterIndex",
      ]);
      if (!Object.keys(cfg).length) throw new E("input");
      for (const [key, value] of Object.entries(cfg)) {
        if (key === "logPath") {
          cfg[key] = absolute(value);
          if (Buffer.byteLength(cfg[key], "utf8") > 199) throw new E("input");
        } else if (
          [
            "appendLogs",
            "timestampsEnabled",
            "autoflush",
            "threadIdsEnabled",
            "enableLogs",
          ].includes(key)
        ) {
          if (typeof value !== "boolean") throw new E("input");
        } else {
          const bounds = {
            logBufferSize: [1, 16777216],
            logLevel: [0, 4],
            chunkSize: [1, 100],
            adapterIndex: [0, 255],
          };
          integer(value, ...bounds[key]);
        }
      }
      o.coreConfig = Object.freeze(cfg);
    }
    for (const [k, def, min, max] of [
      ["maxBufferedChunks", 256, 1, 8192],
      ["maxBufferedBytes", 8388608, 4096, 67108864],
      ["maxChunkBytes", 1048576, 1024, 4194304],
      ["maxSamples", 4096, 1, 65536],
      ["maxValues", 262144, 1, 1048576],
    ])
      o[k] = integer(v[k] ?? def, min, max);
    // Canonical pipe framing has an8MiB response cap,including base64 and row metadata.
    if (v.logPath !== undefined) o.logPath = absolute(v.logPath);
  }
  return Object.freeze(o);
}
function open(o, key) {
  if (o.signal?.aborted) throw new E("aborted");
  if (key && (leases.has(key) || leases.has("brainaccess-probe")))
    throw new E("ownership");
  if (key) leases.add(key);
  try {
    return openWireProcess({
      executable: o.pythonExecutable,
      args: [
        "-u",
        "-B",
        o.bridgePath ?? fileURLToPath(new URL("./bridge.py", import.meta.url)),
      ],
      signal: o.signal,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      maxBytes: 8388608,
      Error: E,
      onExit: () => {
        if (key) leases.delete(key);
      },
    });
  } catch (error) {
    if (key) leases.delete(key);
    throw error;
  }
}
function args(o) {
  const { pythonExecutable, bridgePath, signal, timeoutMs, ...v } = o;
  return v;
}
function runtime(value) {
  const r = object(value, [
    "profile",
    "coreVersion",
    "sizeTBits",
    "byteOrder",
    "platform",
    "vendorPythonImported",
    "symbols",
    "structSizes",
  ]);
  if (
    r.profile !== "brainaccess-c-3.6.1" ||
    r.sizeTBits !== 64 ||
    r.byteOrder !== "little" ||
    r.vendorPythonImported !== false ||
    !["win32", "linux"].includes(r.platform)
  )
    throw new E("backend-version");
  const v = object(r.coreVersion, ["major", "minor", "patch"]);
  if (v.major !== 3 || v.minor !== 6 || v.patch !== 1)
    throw new E("backend-version");
  const sizes = object(r.structSizes, [
    "Version",
    "DeviceInfo",
    "Battery",
    "ChargingSettings",
    "BleDevice",
    "Annotation",
    "CoreConfig",
  ]);
  for (const [k, n] of Object.entries({
    Version: 3,
    DeviceInfo: 24,
    Battery: 3,
    ChargingSettings: 2,
    BleDevice: 16,
    Annotation: 16,
    CoreConfig: 432,
  }))
    if (sizes[k] !== n) throw new E("backend-version");
  dense(r.symbols, 1, 64).forEach((s) => text(s, 128));
  return structuredClone(r);
}
function nativeText(v, max) {
  const r = object(v, ["bytes", "text", "encodingValid"]);
  if (
    !(r.bytes instanceof Uint8Array) ||
    r.bytes.length > max ||
    typeof r.encodingValid !== "boolean" ||
    (r.text !== null && typeof r.text !== "string") ||
    r.encodingValid !== (r.text !== null)
  )
    throw new E("format");
  return r;
}
const bigint = (v) => {
  if (typeof v !== "bigint" || v < 0n || v > 18446744073709551615n)
    throw new E("format");
  return v;
};
function deviceInfo(value) {
  const d = object(value, [
    "model",
    "hardwareVersion",
    "firmwareVersion",
    "serialNumber",
    "samplesPerPacket",
  ]);
  integer(d.model, 0, 255);
  bigint(d.serialNumber);
  integer(d.samplesPerPacket, 1, 65536);
  for (const k of ["hardwareVersion", "firmwareVersion"]) {
    const v = object(d[k], ["major", "minor", "patch"]);
    for (const key of ["major", "minor", "patch"]) integer(v[key], 0, 255);
  }
  return d;
}
/** Explicit read-only connection to obtain a previously unknown serial/features,then disconnect. No channel/configuration/stream writes. */
export async function inspectBrainAccessDevice(input) {
  const o = pin(input, "inspectDevice");
  if (leases.size) throw new E("ownership");
  const pipe = open(o, "brainaccess-probe");
  try {
    const r = object(await pipe.request("inspectDevice", args(o)), [
      "runtime",
      "deviceName",
      "deviceInfo",
      "features",
      "coreConfig",
    ]);
    runtime(r.runtime);
    deviceInfo(r.deviceInfo);
    config(r.coreConfig);
    if (r.deviceName !== o.deviceName) throw new E("ownership");
    const f = object(r.features, [
      "accelerometer",
      "gyroscope",
      "bipolar",
      "electrodeCount",
    ]);
    for (const k of ["accelerometer", "gyroscope", "bipolar"])
      if (typeof f[k] !== "boolean") throw new E("format");
    integer(f.electrodeCount, 0, 255);
    const close = await pipe.close();
    return { ...r, close };
  } catch (error) {
    await pipe.close();
    throw error;
  }
}
function config(value) {
  const c = object(value, [
    "logBufferSize",
    "logPath",
    "logLevel",
    "appendLogs",
    "timestampsEnabled",
    "autoflush",
    "threadIdsEnabled",
    "chunkSize",
    "enableLogs",
    "updatePath",
    "adapterIndex",
  ]);
  bigint(c.logBufferSize);
  bigint(c.chunkSize);
  integer(c.logLevel, -2147483648, 2147483647);
  integer(c.adapterIndex, 0, 255);
  for (const k of [
    "appendLogs",
    "timestampsEnabled",
    "autoflush",
    "threadIdsEnabled",
    "enableLogs",
  ])
    if (typeof c[k] !== "boolean") throw new E("format");
  nativeText(c.logPath, 200);
  nativeText(c.updatePath, 200);
  return c;
}
/** Explicit version/ABI/symbol inspection only;does not initialize Bluetooth or create a manager. */
export async function inspectBrainAccessRuntime(input) {
  const o = pin(input, "inspect"),
    pipe = open(o);
  try {
    return runtime(await pipe.request("inspect", args(o)));
  } finally {
    await pipe.close();
  }
}
/** Explicit blocking SDK scan in a killable child;results preserve original UTF8 bytes and are not authenticated identities. */
export async function discoverBrainAccessSdk(input) {
  const o = pin(input, "discover"),
    pipe = open(o);
  try {
    const r = object(await pipe.request("discover", args(o)), [
      "runtime",
      "coreConfig",
      "devices",
    ]);
    runtime(r.runtime);
    config(r.coreConfig);
    dense(r.devices, 0, o.maxDevices).forEach((d) => {
      const v = object(d, ["name", "macAddress"]);
      nativeText(v.name, 256);
      nativeText(v.macAddress, 256);
    });
    const close = await pipe.close();
    return { ...r, close };
  } catch (error) {
    await pipe.close();
    throw error;
  }
}
/** Explicit one-manager C3.6.1 acquisition. No Python vendor SDK/NumPy/LSL dependency;the selected DLL/SO is supplied by the host. */
export function createBrainAccessSdk(input) {
  const o = pin(input, "init"),
    pipe = open(o, "brainaccess-c:" + o.expectedSerial);
  let meta, readyRuntime, lastFailure, lastSequence, closing;
  const fault = (error) => {
    lastFailure ??= error;
    void pipe.close();
    throw error;
  };
  const ready = pipe
    .request("init", args(o))
    .then((value) => {
      const r = object(value, ["metadata", "runtime", "limits"]);
      readyRuntime = runtime(r.runtime);
      meta = validateBrainAccessSdkMetadata(r.metadata, o.source);
      if (
        meta.deviceName !== o.deviceName ||
        meta.deviceInfo.serialNumber !== o.expectedSerial ||
        meta.sampleRateHz !== o.sampleRateHz ||
        meta.measurementMode !==
          (o.impedanceMode === "off" ? "voltage" : "impedance-excitation")
      )
        throw new E("ownership");
      const limits = object(r.limits, [
        "maxBufferedChunks",
        "maxBufferedBytes",
        "maxChunkBytes",
        "maxSamples",
        "maxValues",
      ]);
      for (const k of Object.keys(limits))
        if (limits[k] !== o[k]) throw new E("format");
      if (Object.keys(limits).length !== 5) throw new E("format");
      return { metadata: meta };
    })
    .catch(fault);
  void ready.catch(() => {});
  let tail = Promise.resolve(),
    pendingOperations = 0,
    reading = false;
  function request(name, value = {}, check = (value) => value) {
    if (pendingOperations >= 16) return Promise.reject(new E("busy"));
    pendingOperations++;
    const operation = tail.then(async () => {
      await ready;
      try {
        return check(await pipe.request(name, value));
      } catch (e) {
        if (e.code === "busy") throw e;
        return fault(e);
      }
    });
    tail = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation.finally(() => pendingOperations--);
  }
  const charging = (r) => {
    const v = object(r, ["enabledOnWhileCharging", "sleepTimeoutMinutes"]);
    if (typeof v.enabledOnWhileCharging !== "boolean") throw new E("format");
    integer(v.sleepTimeoutMinutes, 0, 255);
    return v;
  };
  const streamReceipt = (r) => {
    const v = object(r, [
      "changed",
      "paused",
      "streaming",
      "episode",
      "discardedChunks",
      "deviceRecordingStopped",
    ]);
    if (
      typeof v.changed !== "boolean" ||
      typeof v.paused !== "boolean" ||
      typeof v.streaming !== "boolean" ||
      v.paused === v.streaming ||
      v.deviceRecordingStopped !== false
    )
      throw new E("format");
    integer(v.episode, 0, Number.MAX_SAFE_INTEGER);
    integer(v.discardedChunks, 0, Number.MAX_SAFE_INTEGER);
    return v;
  };
  const controls = {};
  if (o.controls.includes("annotate"))
    controls.annotate = (value) => {
      if (typeof value !== "string" || !/^[\x20-\x7e]{1,1024}$/.test(value))
        throw new E("input");
      return request("annotate", { text: value }, (r) => {
        const v = object(r, ["nativeStatus", "accepted", "clock"]);
        if (
          v.nativeStatus !== 0 ||
          v.accepted !== true ||
          v.clock !== "device-sample-number-no-utc"
        )
          throw new E("format");
        return v;
      });
    };
  if (o.controls.includes("clearAnnotations"))
    controls.clearAnnotations = () =>
      request("clearAnnotations", {}, (r) => {
        const v = object(r, ["invocationCompleted", "clearedVerified"]);
        if (v.invocationCompleted !== true || v.clearedVerified !== false)
          throw new E("format");
        return v;
      });
  if (o.controls.includes("charging"))
    controls.setChargingSettings = (value) => {
      const patch = charging(value);
      return request("setChargingSettings", patch, (r) => {
        const v = object(r, ["accepted", "readback", "matchesRequested"]);
        charging(v.readback);
        if (
          v.accepted !== true ||
          typeof v.matchesRequested !== "boolean" ||
          v.matchesRequested !==
            (v.readback.enabledOnWhileCharging ===
              patch.enabledOnWhileCharging &&
              v.readback.sleepTimeoutMinutes === patch.sleepTimeoutMinutes)
        )
          throw new E("format");
        return v;
      });
    };
  if (o.controls.includes("stream")) {
    controls.pause = () => request("pause", {}, streamReceipt);
    controls.resume = () => request("resume", {}, streamReceipt);
  }
  return Object.freeze({
    ...controls,
    source: o.source,
    ready,
    get closed() {
      return pipe.closed;
    },
    get lastFailure() {
      return lastFailure ?? pipe.lastFailure;
    },
    metadata() {
      if (!meta || pipe.closed) throw new E("closed");
      return structuredClone(meta);
    },
    runtime() {
      if (!readyRuntime || pipe.closed) throw new E("closed");
      return structuredClone(readyRuntime);
    },
    /** Requested fixed plan, not native per-channel readback. New layout/rate/mode requires a new session. */
    getCapturePlan: () =>
      structuredClone({
        channels: o.channels,
        sampleRateHz: o.sampleRateHz,
        impedanceMode: o.impedanceMode,
        verification: "requested-plan-only",
      }),
    getChargingSettings: () => request("getChargingSettings", {}, charging),
    async read() {
      if (reading) throw new E("busy");
      reading = true;
      try {
        return await request("read", {}, (r) => {
          if (r === null) return null;
          const b = snapshotBrainAccessSdkChunk(
            r,
            meta,
            {
              maxSamples: o.maxSamples,
              maxValues: o.maxValues,
              maxRetainedBytes: 8388608,
            },
            lastSequence,
          );
          lastSequence = b.sequence;
          const { metadata, ...chunk } = b;
          return chunk;
        });
      } finally {
        reading = false;
      }
    },
    getStatus: () =>
      request("getStatus", {}, (r) => {
        const v = object(r, [
          "source",
          "connected",
          "streaming",
          "deviceInfo",
          "queue",
          "receivedTimeNs",
        ]);
        source(v.source);
        for (const k of [
          "targetUserId",
          "connectionId",
          "deviceId",
          "transport",
        ])
          if (v.source[k] !== o.source[k]) throw new E("ownership");
        if (
          typeof v.connected !== "boolean" ||
          typeof v.streaming !== "boolean"
        )
          throw new E("format");
        bigint(v.receivedTimeNs);
        const check = validateBrainAccessSdkMetadata(
          { ...meta, deviceInfo: v.deviceInfo },
          o.source,
        );
        if (check.deviceInfo.serialNumber !== o.expectedSerial)
          throw new E("ownership");
        const q = object(v.queue, [
          "queuedChunks",
          "queuedBytes",
          "peakQueuedChunks",
          "peakQueuedBytes",
          "admittedChunks",
          "deliveredChunks",
          "discardedChunks",
          "batteryUpdates",
          "failure",
        ]);
        for (const k of Object.keys(q).filter((k) => k !== "failure"))
          integer(q[k], 0, Number.MAX_SAFE_INTEGER);
        if (
          q.queuedChunks > o.maxBufferedChunks ||
          q.peakQueuedChunks > o.maxBufferedChunks ||
          q.queuedBytes > o.maxBufferedBytes ||
          q.peakQueuedBytes > o.maxBufferedBytes ||
          q.failure !== null
        )
          throw new E("format");
        return v;
      }),
    getCoreConfig: () => request("getCoreConfig", {}, config),
    getBattery: () =>
      request("getBattery", {}, (r) => {
        const v = object(r, [
          "level",
          "isChargerConnected",
          "isCharging",
          "updatesObserved",
          "lastUpdate",
          "freshness",
        ]);
        integer(v.level, 0, 255);
        integer(v.updatesObserved, 0, Number.MAX_SAFE_INTEGER);
        if (
          typeof v.isChargerConnected !== "boolean" ||
          typeof v.isCharging !== "boolean" ||
          v.freshness !==
            (v.updatesObserved
              ? "callback-observed"
              : "cached-before-any-update")
        )
          throw new E("format");
        if (v.lastUpdate !== null) {
          const b = object(v.lastUpdate, [
            "level",
            "isChargerConnected",
            "isCharging",
            "receivedTimeNs",
          ]);
          integer(b.level, 0, 255);
          bigint(b.receivedTimeNs);
          if (
            typeof b.isChargerConnected !== "boolean" ||
            typeof b.isCharging !== "boolean"
          )
            throw new E("format");
        }
        if (!!v.updatesObserved !== (v.lastUpdate !== null))
          throw new E("format");
        return v;
      }),
    getAnnotations(options = {}) {
      const a = object(options, ["offset", "limit"]),
        offset = integer(a.offset ?? 0, 0, 4096),
        limit = integer(a.limit ?? 256, 1, 256);
      return request("getAnnotations", { offset, limit }, (r) => {
        const v = object(r, [
          "total",
          "offset",
          "nextOffset",
          "records",
          "clock",
          "source",
        ]);
        integer(v.total, 0, 4096);
        if (v.offset !== offset || v.clock !== "device-sample-number-no-utc")
          throw new E("format");
        const records = dense(v.records, 0, limit);
        for (const record of records) {
          const q = object(record, ["sampleNumber", "annotation"]);
          bigint(q.sampleNumber);
          nativeText(q.annotation, 1024);
        }
        if (
          v.nextOffset !== offset + records.length ||
          v.nextOffset > Math.max(offset, v.total)
        )
          throw new E("format");
        for (const k of [
          "targetUserId",
          "connectionId",
          "deviceId",
          "transport",
        ])
          if (v.source?.[k] !== o.source[k]) throw new E("ownership");
        return v;
      });
    },
    readLog(options = {}) {
      if (!o.logPath) throw new E("unsupported");
      const a = object(options, ["offset", "maxBytes"]),
        offset = integer(a.offset ?? 0, 0, Number.MAX_SAFE_INTEGER),
        maxBytes = integer(a.maxBytes ?? 65536, 1, 1048576);
      return request("readLog", { offset, maxBytes }, (r) => {
        const v = object(r, [
          "exists",
          "offset",
          "nextOffset",
          "bytes",
          "sizeAtRead",
          "modifiedTimeNs",
          "eof",
        ]);
        if (
          typeof v.exists !== "boolean" ||
          typeof v.eof !== "boolean" ||
          v.offset !== offset ||
          !(v.bytes instanceof Uint8Array) ||
          v.bytes.length > maxBytes ||
          v.nextOffset !== offset + v.bytes.length
        )
          throw new E("format");
        bigint(v.sizeAtRead);
        if (v.modifiedTimeNs !== null && typeof v.modifiedTimeNs !== "bigint")
          throw new E("format");
        return v;
      });
    },
    stats: () => ({
      ...pipe.stats(),
      pendingOperations,
      maxPendingOperations: 16,
    }),
    close() {
      if (closing) return closing;
      closing = pipe.close().then((r) => {
        const stopped = r.nativeStreamStopped === true,
          clean =
            r.disconnected === true &&
            r.managerFreed === true &&
            r.coreCloseCompleted === true &&
            r.coreCloseStatus === 0;
        const failure = lastFailure ?? pipe.lastFailure;
        return {
          ...r,
          forced: r.forced || !stopped || !clean,
          nativeStreamStopped: stopped,
          deviceRecordingStopped: false,
          quarantined: r.quarantined === true || !clean || !stopped || r.forced,
          ...(failure
            ? {
                failure: {
                  code: failure.code,
                  ...(failure.nativeStatus === undefined
                    ? {}
                    : { nativeStatus: failure.nativeStatus }),
                },
              }
            : {}),
        };
      });
      return closing;
    },
  });
}
/** Minimal familiar getters;runtime/library/device/source/channel choices are pinned before common setup. */
export function brainAccessSdkDevice(selection, input) {
  const o = pin(input, "init");
  if (Object.hasOwn(input, "signal")) throw new E("input");
  return brainAccessSdkSourceDevice(selection, {
    source: o.source,
    maxSamples: o.maxSamples,
    maxValues: o.maxValues,
    maxRetainedBytes: 8388608,
    connect: (signal) => createBrainAccessSdk({ ...o, signal }),
  });
}
