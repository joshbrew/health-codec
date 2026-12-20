import { apexDiagnostics } from "./tools.mjs";
import { apexManagement } from "./management.mjs";
import { assertNativeRuntimeTables } from "../native-layout.mjs";
import { fileURLToPath } from "node:url";
import { createSource } from "health-codec";
import {
  tmsiApexSourceDevice,
  validateTmsiApexDescriptor,
  snapshotTmsiApexStructure,
  snapshotTmsiApexNativeChunk,
  snapshotTmsiApexChunk,
} from "health-codec/local/tmsi/apex";
import {
  nativeObject,
  nativeInteger,
  nativePath,
  openNativeRequests,
} from "../native-requests.mjs";
export class TmsiApexNativeError extends Error {
  constructor(code, nativeStatus) {
    super(`TMSi APEX native: ${code}`);
    this.name = "TmsiApexNativeError";
    this.code = code;
    if (nativeStatus !== undefined) this.nativeStatus = nativeStatus;
  }
}
const E = TmsiApexNativeError,
  object = (v, k) => nativeObject(v, k, E),
  integer = (v, a, b) => nativeInteger(v, a, b, E);
function pin(input, operation) {
  const base = [
      "pythonExecutable",
      "libraryPath",
      "librarySha256",
      "bridgePath",
      "signal",
      "timeoutMs",
      "closeTimeoutMs",
      "leaseMs",
      "maxDevices",
      "interface",
    ],
    device = ["deviceId", "expectedSerial", "dongleId", "expectedDongleSerial"],
    v = object(
      input,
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
    );
  if (
    typeof v.librarySha256 !== "string" ||
    !/^[a-fA-F0-9]{64}$/.test(v.librarySha256)
  )
    throw new E("input");
  const o = {
    pythonExecutable: nativePath(v.pythonExecutable, E),
    libraryPath: nativePath(v.libraryPath, E),
    librarySha256: v.librarySha256.toLowerCase(),
    timeoutMs: integer(v.timeoutMs ?? 30000, 1, 120000),
    closeTimeoutMs: integer(v.closeTimeoutMs ?? 5000, 100, 30000),
    leaseMs: integer(v.leaseMs ?? 30000, 1000, 60000),
    maxDevices: integer(v.maxDevices ?? 16, 1, 64),
    interface: v.interface ?? 1,
  };
  if (![1, 6].includes(o.interface)) throw new E("input");
  if (v.bridgePath !== undefined) o.bridgePath = nativePath(v.bridgePath, E);
  if (v.signal !== undefined) {
    if (!(v.signal instanceof AbortSignal)) throw new E("input");
    o.signal = v.signal;
  }
  if (["init", "inspectDevice"].includes(operation)) {
    o.deviceId = integer(v.deviceId, 0, 65534);
    o.expectedSerial = integer(v.expectedSerial, 0, 4294967295);
    if (o.interface === 6) {
      o.dongleId = integer(v.dongleId, 0, 65534);
      o.expectedDongleSerial = integer(v.expectedDongleSerial, 0, 4294967295);
    } else if (v.dongleId !== undefined || v.expectedDongleSerial !== undefined)
      throw new E("input");
  }
  if (operation === "init") {
    const s = object(v.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]);
    if (
      Object.keys(s).length !== 4 ||
      Object.values(s).some(
        (v) =>
          typeof v !== "string" ||
          !v.trim() ||
          v.length > 256 ||
          /[\x00-\x1f\x7f]/.test(v),
      ) ||
      s.transport !== "native"
    )
      throw new E("input");
    o.source = createSource(s);
    o.mode = v.mode ?? "signal";
    if (!["signal", "impedance"].includes(o.mode)) throw new E("input");
    if (o.mode === "signal") {
      const flags = object(v.sampling, [
        "disableLiveImpedance",
        "disableAverageReference",
      ]);
      if (
        Object.keys(flags).length !== 2 ||
        Object.values(flags).some((v) => typeof v !== "boolean")
      )
        throw new E("input");
      Object.assign(o, flags);
    } else if (v.sampling !== undefined) throw new E("input");
    o.batchSamples = integer(v.batchSamples ?? 128, 1, 4096);
    o.maxValues = integer(v.maxValues ?? 262144, 1, 1048576);
    o.maxRetainedBytes = integer(v.maxRetainedBytes ?? 8388608, 1024, 67108864);
    o.firstDataTimeoutMs = integer(v.firstDataTimeoutMs ?? 5000, 1, 120000);
  }
  return Object.freeze(o);
}
function args(o) {
  const { pythonExecutable, bridgePath, signal, timeoutMs, ...v } = o;
  return v;
}
const open = (o, claim = true) =>
  openNativeRequests(o, {
    helper: fileURLToPath(new URL("./bridge.py", import.meta.url)),
    Error: E,
    leaseKey: "tmsi-apex",
    claim,
  });
function runtime(value, o, symbols = 20) {
  const r = object(value, [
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
    r.profile !== "tmsi-apex-python-interface-5.3.0.0-c" ||
    r.librarySha256 !== o.librarySha256 ||
    r.pointerBits !== 64 ||
    r.byteOrder !== "little" ||
    !["win32", "linux"].includes(r.platform) ||
    r.vendorPythonImported !== false ||
    !Array.isArray(r.symbols) ||
    r.symbols.length !== symbols ||
    !r.structSizes ||
    Object.keys(r.structSizes).length !== 27
  )
    throw new E("backend-version");
  r.libraryVersion = snapshotTmsiApexStructure(
    r.libraryVersion,
    "TMSiDeviceDriverVersionInfo",
  );
  assertNativeRuntimeTables(
    r,
    new URL("./abi.json", import.meta.url),
    symbols,
    E,
  );
  return structuredClone(r);
}
function descriptor(value, o) {
  const d = validateTmsiApexDescriptor(value);
  if (d.info.SerialNumber !== o.expectedSerial) throw new E("ownership");
  return d;
}
async function probe(input, operation) {
  const o = pin(input, operation),
    c = open(o, operation !== "inspect");
  try {
    const v = await c.probe(operation, args(o));
    if (operation === "inspect") return runtime(v, o);
    const r = object(
      v,
      operation === "discover"
        ? [
            "runtime",
            "devices",
            "dongles",
            "deviceTableAtCapacity",
            "dongleTableAtCapacity",
          ]
        : ["runtime", "descriptor"],
    );
    r.runtime = runtime(r.runtime, o);
    if (operation === "discover") {
      for (const [key, type] of [
        ["devices", "TMSiDevList"],
        ["dongles", "TMSiDongleList"],
      ]) {
        if (!Array.isArray(r[key]) || r[key].length > o.maxDevices)
          throw new E("format");
        r[key] = r[key].map((v) => snapshotTmsiApexStructure(v, type));
      }
      if (
        r.deviceTableAtCapacity !== (r.devices.length === o.maxDevices) ||
        r.dongleTableAtCapacity !== (r.dongles.length === o.maxDevices)
      )
        throw new E("format");
    } else r.descriptor = descriptor(r.descriptor, o);
    return { ...r, close: await c.close() };
  } finally {
    await c.close();
  }
}
export const inspectTmsiApexRuntime = (o) => probe(o, "inspect");
export const discoverTmsiApex = (o) => probe(o, "discover");
export const inspectTmsiApexDevice = (o) => probe(o, "inspectDevice");
/** Explicit idle owner;never starts live sampling. */
export function openTmsiApex(input) {
  const o = pin(input, "inspectDevice"),
    c = open(o);
  return apexManagement(o, c, { Error: E, runtime, descriptor, args });
}
/** Explicit pre-open pairing of observed exact device/dongle identities;no discovery retry or inferred connected state. */
export async function pairTmsiApex(input) {
  const o = pin(input, "inspectDevice");
  if (o.interface !== 6) throw new E("input");
  const c = open(o);
  try {
    const v = object(await c.probe("pair", args(o)), [
        "runtime",
        "device",
        "dongle",
        "nativeStatus",
      ]),
      info = runtime(v.runtime, o, 21),
      device = snapshotTmsiApexStructure(v.device, "TMSiDevList"),
      dongle = snapshotTmsiApexStructure(v.dongle, "TMSiDongleList");
    if (
      v.nativeStatus !== 0 ||
      device.TMSiDeviceID !== o.deviceId ||
      device.SerialNumberDataRecorder !== o.expectedSerial ||
      dongle.TMSiDongleID !== o.dongleId ||
      dongle.SerialNumber !== o.expectedDongleSerial
    )
      throw new E("ownership");
    return {
      runtime: info,
      device,
      dongle,
      nativeStatus: 0,
      close: await c.close(),
    };
  } finally {
    await c.close();
  }
}
export function createTmsiApex(input) {
  const o = pin(input, "init"),
    c = open(o);
  let meta, info, sequence, closing;
  const ready = c.initialize("init", args(o), (value) => {
    const r = object(value, ["runtime", "descriptor", "allocatedValues"]);
    info = runtime(r.runtime, o);
    const d = descriptor(r.descriptor, o),
      n = o.mode === "signal" ? d.channels.length : d.impedanceChannels.length;
    if (!n || r.allocatedValues !== o.batchSamples * n) throw new E("format");
    meta = {
      profile: info.profile,
      source: o.source,
      mode: o.mode,
      descriptor: d,
    };
    return { metadata: structuredClone(meta) };
  });
  const limits = {
    maxSamples: o.batchSamples,
    maxValues: o.maxValues,
    maxRetainedBytes: o.maxRetainedBytes,
  };
  const read = () =>
    c.read((value) => {
      if (value === null) return null;
      const r = snapshotTmsiApexNativeChunk(value, meta, limits, sequence);
      sequence = r.sequence;
      return r;
    });
  return Object.freeze({
    source: o.source,
    ready,
    get closed() {
      return c.closed;
    },
    get lastFailure() {
      return c.lastFailure;
    },
    read,
    metadata() {
      if (!meta || c.closed) throw new E("closed");
      return structuredClone(meta);
    },
    runtime() {
      if (!info || c.closed) throw new E("closed");
      return structuredClone(info);
    },
    async getImpedance() {
      if (o.mode !== "impedance") throw new E("unsupported");
      const raw = await read();
      return raw === null ? null : snapshotTmsiApexChunk(raw, meta, limits);
    },
    getConfiguration: () =>
      c.request("getConfiguration", (v) => descriptor(v, o)),
    ...apexDiagnostics(c, o, E),
    stats: () => c.stats(),
    close: () =>
      (closing ??= c.close().then((r) => ({
        ...r,
        forced:
          r.forced ||
          r.handleClosed !== true ||
          (r.samplingStopStatus !== null && r.samplingStopStatus !== 0),
        standaloneRecordingStopped: false,
      }))),
  });
}
export function tmsiApexDevice(selection, input) {
  const o = pin(input, "init");
  if (Object.hasOwn(input, "signal")) throw new E("input");
  const { disableLiveImpedance, disableAverageReference, ...pinned } = o;
  if (o.mode === "signal")
    pinned.sampling = { disableLiveImpedance, disableAverageReference };
  return tmsiApexSourceDevice(selection, {
    source: o.source,
    maxSamples: o.batchSamples,
    maxValues: o.maxValues,
    maxRetainedBytes: o.maxRetainedBytes,
    connect: (signal) => createTmsiApex({ ...pinned, signal }),
  });
}
