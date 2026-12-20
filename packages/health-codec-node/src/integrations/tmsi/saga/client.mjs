import { isAbsolute, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { createSource } from "health-codec";
import {
  tmsiSagaSourceDevice,
  validateTmsiSagaDescriptor,
  snapshotTmsiSagaStructure,
  snapshotTmsiSagaNativeChunk,
} from "health-codec/local/tmsi/saga";
import { openWireProcess } from "../../../transports/process/wire-process.mjs";
import { sagaManagement } from "./management.mjs";
import { assertNativeRuntimeTables } from "../native-layout.mjs";
export class TmsiSagaNativeError extends Error {
  constructor(code, nativeStatus) {
    super(`TMSi SAGA native: ${code}`);
    this.name = "TmsiSagaNativeError";
    this.code = code;
    if (nativeStatus !== undefined) this.nativeStatus = nativeStatus;
  }
}
const E = TmsiSagaNativeError,
  leases = new Set();
function object(v, keys) {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const copy = Object.create(null);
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
    copy[k] = d.value;
  }
  return copy;
}
function integer(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new E("input");
  return v;
}
function path(v) {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > 4096 ||
    /[\x00-\x1f\x7f]/.test(v) ||
    !isAbsolute(v)
  )
    throw new E("input");
  return normalize(v);
}
function pin(input, operation) {
  const base = [
      "pythonExecutable",
      "libraryPath",
      "librarySha256",
      "bridgePath",
      "timeoutMs",
      "closeTimeoutMs",
      "leaseMs",
      "signal",
      "maxDevices",
      "dockInterface",
      "recorderInterface",
    ],
    device = ["deviceId", "expectedSerial", "expectedDockSerial"],
    keys =
      operation === "init"
        ? [
            ...base,
            ...device,
            "source",
            "mode",
            "sampling",
            "batchSamples",
            "maxValues",
            "maxRetainedBytes",
            "firstDataTimeoutMs",
          ]
        : operation === "inspectDevice"
          ? [...base, ...device]
          : base,
    v = object(input, keys);
  if (
    typeof v.librarySha256 !== "string" ||
    !/^[a-fA-F0-9]{64}$/.test(v.librarySha256)
  )
    throw new E("input");
  const o = {
    pythonExecutable: path(v.pythonExecutable),
    libraryPath: path(v.libraryPath),
    librarySha256: v.librarySha256.toLowerCase(),
    timeoutMs: integer(v.timeoutMs ?? 30000, 1, 120000),
    closeTimeoutMs: integer(v.closeTimeoutMs ?? 5000, 100, 30000),
    leaseMs: integer(v.leaseMs ?? 30000, 1000, 60000),
    maxDevices: integer(v.maxDevices ?? 16, 1, 64),
    dockInterface: v.dockInterface ?? 1,
    recorderInterface: v.recorderInterface ?? 4,
  };
  if (
    ![1, 2].includes(o.dockInterface) ||
    ![3, 4, 5].includes(o.recorderInterface)
  )
    throw new E("input");
  if (v.bridgePath !== undefined) o.bridgePath = path(v.bridgePath);
  if (v.signal !== undefined) {
    if (!(v.signal instanceof AbortSignal)) throw new E("input");
    o.signal = v.signal;
  }
  if (["init", "inspectDevice"].includes(operation))
    for (const k of device)
      o[k] = integer(v[k], 0, k === "deviceId" ? 65534 : 4294967295);
  if (operation === "init") {
    const s = object(v.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]);
    for (const k of Object.keys(s))
      if (
        typeof s[k] !== "string" ||
        !s[k].length ||
        s[k].length > 256 ||
        /[\x00-\x1f\x7f]/.test(s[k])
      )
        throw new E("input");
    if (
      Object.keys(s).length !== 4 ||
      Object.values(s).some((v) => !v.trim()) ||
      s.transport !== "native"
    )
      throw new E("input");
    o.source = createSource(s);
    o.mode = v.mode ?? "signal";
    if (!["signal", "impedance"].includes(o.mode)) throw new E("input");
    if (o.mode === "signal") {
      const sampling = object(v.sampling, [
        "disableAutoswitch",
        "disableRepairLogging",
        "disableAverageReference",
      ]);
      if (Object.keys(sampling).length !== 3) throw new E("input");
      for (const k of Object.keys(sampling)) {
        if (typeof sampling[k] !== "boolean") throw new E("input");
        o[k] = sampling[k];
      }
    } else if (v.sampling !== undefined) throw new E("input");
    o.batchSamples = integer(v.batchSamples ?? 128, 1, 4096);
    o.maxValues = integer(v.maxValues ?? 262144, 1, 1048576);
    o.maxRetainedBytes = integer(v.maxRetainedBytes ?? 8388608, 1024, 67108864);
    o.firstDataTimeoutMs = integer(v.firstDataTimeoutMs ?? 5000, 1, 120000);
  }
  return Object.freeze(o);
}
function open(o, claim = false) {
  if (o.signal?.aborted) throw new E("aborted");
  // Discovery requires no open handle. Conservatively serialize all SAGA probes/
  // acquisitions in this coordinator;leases release only on actual child exit.
  if (claim && leases.size) throw new E("ownership");
  const key = claim ? {} : undefined;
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
  } catch (e) {
    if (key) leases.delete(key);
    throw e;
  }
}
function args(o) {
  const { pythonExecutable, bridgePath, timeoutMs, signal, ...v } = o;
  return v;
}
function runtime(r, o, symbols = 11) {
  const v = object(r, [
    "profile",
    "librarySha256",
    "pointerBits",
    "byteOrder",
    "platform",
    "libraryVersion",
    "vendorPythonImported",
    "symbols",
    "structSizes",
  ]);
  if (
    v.profile !== "tmsi-saga-python-interface-5.3.0.0-c" ||
    v.librarySha256 !== o.librarySha256 ||
    v.pointerBits !== 64 ||
    v.byteOrder !== "little" ||
    !["win32", "linux"].includes(v.platform) ||
    v.libraryVersion !== null ||
    v.vendorPythonImported !== false ||
    !Array.isArray(v.symbols) ||
    v.symbols.length !== symbols
  )
    throw new E("backend-version");
  if (!v.structSizes || Object.keys(v.structSizes).length !== 17)
    throw new E("backend-version");
  for (const n of Object.values(v.structSizes)) integer(n, 1, 4096);
  assertNativeRuntimeTables(
    v,
    new URL("./abi.json", import.meta.url),
    symbols,
    E,
  );
  return structuredClone(v);
}
function descriptor(value, o) {
  const d = validateTmsiSagaDescriptor(value);
  if (
    d.status.DRSerialNr !== o.expectedSerial ||
    d.status.DSSerialNr !== o.expectedDockSerial
  )
    throw new E("ownership");
  return d;
}
async function probe(input, operation) {
  const o = pin(input, operation),
    pipe = open(o, operation !== "inspect");
  try {
    const value = await pipe.request(operation, args(o));
    if (operation === "inspect") return runtime(value, o);
    const r = object(
      value,
      operation === "discover"
        ? ["runtime", "devices"]
        : ["runtime", "descriptor"],
    );
    runtime(r.runtime, o);
    if (operation === "discover") {
      if (!Array.isArray(r.devices) || r.devices.length > o.maxDevices)
        throw new E("format");
      r.devices = r.devices.map((d) =>
        snapshotTmsiSagaStructure(d, "TMSiDevList"),
      );
    } else r.descriptor = descriptor(r.descriptor, o);
    return { ...r, close: await pipe.close() };
  } finally {
    await pipe.close();
  }
}
export const inspectTmsiSagaRuntime = (input) => probe(input, "inspect");
export const discoverTmsiSaga = (input) => probe(input, "discover");
export const inspectTmsiSagaDevice = (input) => probe(input, "inspectDevice");
/** Open an idle owner for explicit settings and card workflows;never starts live sampling. */
export function openTmsiSaga(input) {
  const o = pin(input, "inspectDevice"),
    pipe = open(o, true);
  return sagaManagement(o, pipe, { Error: E, runtime, descriptor, args });
}
export function createTmsiSaga(input) {
  const o = pin(input, "init"),
    pipe = open(o, true);
  let meta, info, failure, sequence, closing;
  const fault = (e) => {
    const error =
      e instanceof E ? e : new E(e?.code ?? "format", e?.nativeStatus);
    failure ??= error;
    void pipe.close();
    throw error;
  };
  const ready = pipe
    .request("init", args(o))
    .then((value) => {
      const r = object(value, [
        "runtime",
        "descriptor",
        "activeChannelIndices",
        "allocatedValues",
      ]);
      info = runtime(r.runtime, o);
      const d = descriptor(r.descriptor, o);
      const active = d.channels.flatMap((ch, i) =>
        ch[o.mode === "signal" ? "ChanDivider" : "ImpDivider"] >= 0 ? [i] : [],
      );
      if (
        !active.length ||
        !Array.isArray(r.activeChannelIndices) ||
        active.length !== r.activeChannelIndices.length ||
        active.some((i, k) => i !== r.activeChannelIndices[k]) ||
        r.allocatedValues !== active.length * o.batchSamples
      )
        throw new E("format");
      meta = {
        profile: info.profile,
        source: o.source,
        mode: o.mode,
        descriptor: d,
        activeChannelIndices: active,
      };
      return { metadata: structuredClone(meta) };
    })
    .catch(fault);
  void ready.catch(() => {});
  let tail = Promise.resolve(),
    pendingOperations = 0,
    reading = false;
  function request(name, check = (v) => v) {
    if (pendingOperations >= 16) return Promise.reject(new E("busy"));
    pendingOperations++;
    const task = tail.then(async () => {
      await ready;
      try {
        return check(await pipe.request(name));
      } catch (e) {
        return fault(e);
      }
    });
    tail = task.catch(() => {});
    return task.finally(() => pendingOperations--);
  }
  return Object.freeze({
    source: o.source,
    ready,
    get closed() {
      return pipe.closed;
    },
    get lastFailure() {
      return failure ?? pipe.lastFailure;
    },
    metadata() {
      if (!meta || pipe.closed) throw new E("closed");
      return structuredClone(meta);
    },
    runtime() {
      if (!info || pipe.closed) throw new E("closed");
      return structuredClone(info);
    },
    async read() {
      if (reading) throw new E("busy");
      reading = true;
      try {
        return await request("read", (v) => {
          if (v === null) return null;
          const r = snapshotTmsiSagaNativeChunk(
            v,
            meta,
            {
              maxSamples: o.batchSamples,
              maxValues: o.maxValues,
              maxRetainedBytes: o.maxRetainedBytes,
            },
            sequence,
          );
          sequence = r.sequence;
          return r;
        });
      } finally {
        reading = false;
      }
    },
    getConfiguration: () =>
      request("getConfiguration", (v) => descriptor(v, o)),
    getStatus: () =>
      request("getStatus", (v) => {
        const r = object(v, [
          "status",
          "receivedTimeNs",
          "nativeReads",
          "deliveredChunks",
          "emptyReads",
          "allocatedValues",
          "hostQueueChunks",
        ]);
        const status = snapshotTmsiSagaStructure(r.status, "TMSiDevStatReport");
        if (
          status.DRSerialNr !== o.expectedSerial ||
          status.DSSerialNr !== o.expectedDockSerial
        )
          throw new E("ownership");
        if (typeof r.receivedTimeNs !== "bigint") throw new E("format");
        for (const k of [
          "nativeReads",
          "deliveredChunks",
          "emptyReads",
          "allocatedValues",
          "hostQueueChunks",
        ])
          integer(r[k], 0, Number.MAX_SAFE_INTEGER);
        return { ...r, status };
      }),
    getFullStatus: () =>
      request("getFullStatus", (v) => {
        const r = object(v, [
          "status",
          "batteries",
          "clock",
          "storage",
          "receivedTimeNs",
        ]);
        const status = snapshotTmsiSagaStructure(
          r.status,
          "TMSiDevFullStatReport",
        );
        if (
          status.DRSerialNr !== o.expectedSerial ||
          status.DSSerialNr !== o.expectedDockSerial
        )
          throw new E("ownership");
        if (
          !Array.isArray(r.batteries) ||
          r.batteries.length > 16 ||
          typeof r.receivedTimeNs !== "bigint"
        )
          throw new E("format");
        return {
          status,
          batteries: r.batteries.map((b) =>
            snapshotTmsiSagaStructure(b, "TMSiDevBatReport"),
          ),
          clock: snapshotTmsiSagaStructure(r.clock, "TMSiTime"),
          storage: snapshotTmsiSagaStructure(r.storage, "TMSiDevStorageReport"),
          receivedTimeNs: r.receivedTimeNs,
        };
      }),
    getSensors: () =>
      request("getSensors", (v) => {
        if (!Array.isArray(v) || v.length > 256) throw new E("format");
        return v.map((s) => snapshotTmsiSagaStructure(s, "TMSiDevGetSens"));
      }),
    stats: () => ({
      ...pipe.stats(),
      pendingOperations,
      maxPendingOperations: 16,
    }),
    close() {
      return (closing ??= pipe.close().then((r) => ({
        ...r,
        forced:
          r.forced ||
          r.handleClosed !== true ||
          (r.samplingStopStatus !== null && r.samplingStopStatus !== 0),
        standaloneRecordingStopped: false,
      })));
    },
  });
}
/** Inert object-tree definition;hardware starts only at board.start({}). */
export function tmsiSagaDevice(selection, input) {
  const o = pin(input, "init");
  if (Object.hasOwn(input, "signal")) throw new E("input");
  // Preserve canonical public option shape when handing a pinned source to create.
  const {
    disableAutoswitch,
    disableRepairLogging,
    disableAverageReference,
    ...pinned
  } = o;
  if (o.mode === "signal")
    pinned.sampling = {
      disableAutoswitch,
      disableRepairLogging,
      disableAverageReference,
    };
  return tmsiSagaSourceDevice(selection, {
    source: o.source,
    maxSamples: o.batchSamples,
    maxValues: o.maxValues,
    maxRetainedBytes: o.maxRetainedBytes,
    connect: (signal) => createTmsiSaga({ ...pinned, signal }),
  });
}
