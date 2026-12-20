import { fileURLToPath } from "node:url";
import { isIP } from "node:net";
import { createSource } from "health-codec";
import {
  captureClariusCastEvent,
  clariusCastSourceDevice,
} from "health-codec/local/clarius";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
import {
  nativeObject,
  nativeInteger,
  nativePath,
} from "../../transports/process/native-validation.mjs";
export class ClariusCastNativeError extends Error {
  constructor(code, nativeStatus) {
    super(`Clarius Cast native: ${code}`);
    this.name = "ClariusCastNativeError";
    this.code = code;
    if (nativeStatus !== undefined) this.nativeStatus = nativeStatus;
  }
}
const E = ClariusCastNativeError,
  integer = (n, min, max) => nativeInteger(n, min, max, E);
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
  ];
  const v = nativeObject(
    input,
    operation === "inspect"
      ? base
      : [
          ...base,
          "source",
          "address",
          "port",
          "certificate",
          "storeDir",
          "width",
          "height",
          "connectionTimeoutMs",
          "disconnectTimeoutMs",
          "readWaitMs",
          "maxFrameBytes",
          "maxPositions",
          "maxTextBytes",
          "maxBufferedReadings",
          "maxBufferedBytes",
        ],
    E,
  );
  if (
    typeof v.librarySha256 !== "string" ||
    !/^[a-f0-9]{64}$/i.test(v.librarySha256)
  )
    throw new E("input");
  const o = {
    pythonExecutable: nativePath(v.pythonExecutable, E),
    libraryPath: nativePath(v.libraryPath, E),
    librarySha256: v.librarySha256.toLowerCase(),
    timeoutMs: integer(v.timeoutMs ?? 30000, 1, 120000),
    closeTimeoutMs: integer(v.closeTimeoutMs ?? 5000, 100, 30000),
    leaseMs: integer(v.leaseMs ?? 30000, 1000, 60000),
  };
  if (v.bridgePath !== undefined) o.bridgePath = nativePath(v.bridgePath, E);
  if (v.signal !== undefined) {
    if (!(v.signal instanceof AbortSignal)) throw new E("input");
    o.signal = v.signal;
  }
  if (operation === "inspect") return o;
  const identity = nativeObject(
    v.source,
    ["targetUserId", "connectionId", "deviceId", "transport"],
    E,
  );
  if (
    Object.values(identity).some((s) => typeof s !== "string" || s.length > 256)
  )
    throw new E("input");
  o.source = createSource(identity);
  if (o.source.transport !== "native") throw new E("input");
  if (
    typeof v.address !== "string" ||
    !isIP(v.address) ||
    typeof v.certificate !== "string" ||
    !v.certificate.length ||
    v.certificate.length > 65536 ||
    v.certificate.includes("\0")
  )
    throw new E("input");
  Object.assign(o, {
    address: v.address,
    port: integer(v.port, 1, 65535),
    certificate: v.certificate,
    storeDir: nativePath(v.storeDir, E),
    width: integer(v.width ?? 640, 1, 8192),
    height: integer(v.height ?? 480, 1, 8192),
    connectionTimeoutMs: integer(v.connectionTimeoutMs ?? 10000, 1, 60000),
    disconnectTimeoutMs: integer(v.disconnectTimeoutMs ?? 1000, 1, 10000),
    readWaitMs: integer(v.readWaitMs ?? 100, 1, 1000),
    maxFrameBytes: integer(v.maxFrameBytes ?? 4194304, 1, 33554432),
    maxPositions: integer(v.maxPositions ?? 256, 1, 1024),
    maxTextBytes: integer(v.maxTextBytes ?? 16384, 1, 65536),
    maxBufferedReadings: integer(v.maxBufferedReadings ?? 4, 1, 64),
    maxBufferedBytes: integer(v.maxBufferedBytes ?? 33554432, 1024, 67108864),
  });
  if (
    o.width * o.height * 4 > o.maxFrameBytes ||
    o.connectionTimeoutMs >= o.timeoutMs ||
    o.readWaitMs >= o.timeoutMs ||
    o.disconnectTimeoutMs >= o.closeTimeoutMs
  )
    throw new E("input");
  return o;
}
function runtime(value, o) {
  if (
    !value ||
    value.headerVersion !== "13.1.0" ||
    value.librarySha256 !== o.librarySha256 ||
    value.pointerBits !== 64 ||
    value.byteOrder !== "little" ||
    value.vendorPythonImported !== false ||
    value.runtimeVersion !== null
  )
    throw new E("backend-version");
  const sizes = {
    CusTgcInfo: 16,
    CusPosInfo: 112,
    CusProbeInfo: 20,
    CusProcessedImageInfo: 232,
    CusRawImageInfo: 240,
    CusSpectralImageInfo: 48,
    Args: 16,
    CusInitParams: 104,
  };
  for (const [key, size] of Object.entries(sizes))
    if (value.structures?.[key]?.size !== size) throw new E("backend-version");
  return Object.freeze(value);
}
function open(o) {
  return openWireProcess({
    executable: o.pythonExecutable,
    args: [
      "-B",
      "-u",
      o.bridgePath ?? fileURLToPath(new URL("./bridge.py", import.meta.url)),
    ],
    signal: o.signal,
    timeoutMs: o.timeoutMs,
    closeTimeoutMs: o.closeTimeoutMs,
    maxBytes: 50331648,
    Error: E,
  });
}
function wireOptions(o) {
  const { pythonExecutable, bridgePath, signal, source, ...rest } = o;
  return rest;
}
function closeReceipt(value) {
  return Object.freeze({
    disconnectStatus: null,
    disconnectCallbackStatus: null,
    destroyStatus: null,
    callbacksDetachedByDestroy: false,
    retainedReadings: 0,
    retainedBytes: 0,
    ...value,
  });
}
/** Explicitly loads a hash-pinned C runtime and calls only castDefaultInitParams. No castInit/connect/probe operation. */
export async function inspectClariusCast(input) {
  const o = pin(input, "inspect");
  if (o.signal?.aborted) throw new E("aborted");
  const pipe = open(o);
  try {
    const r = await pipe.request("inspect", wireOptions(o));
    runtime(r?.runtime, o);
    if (r.defaultInitZero !== true) throw new E("backend-version");
    return Object.freeze({
      ...r,
      closeResult: closeReceipt(await pipe.close()),
    });
  } catch (error) {
    error.closeResult = closeReceipt(await pipe.close());
    throw error;
  }
}
/** Starts exactly one SDK child and explicitly selected App endpoint. A successful connect request is not readiness:
 * the child waits for CusConnectFn, revision match and castIsConnected before this resolves. No retries/controls. */
export async function openClariusCast(input) {
  const o = pin(input, "init");
  if (o.signal?.aborted) throw new E("aborted");
  const pipe = open(o);
  let result,
    closing,
    busy = false;
  try {
    result = await pipe.request("init", wireOptions(o));
    runtime(result?.runtime, o);
    if (
      result.defaultInitZero !== true ||
      result.connection?.swRevMatch !== 0 ||
      !Number.isInteger(result.connection?.imagePort) ||
      result.connection.imagePort < 1 ||
      result.connection.imagePort > 65535 ||
      !Number.isInteger(result.connection?.imuPort) ||
      result.connection.imuPort < 0 ||
      result.connection.imuPort > 65535
    )
      throw new E("format");
  } catch (error) {
    error.closeResult = closeReceipt(await pipe.close());
    throw error;
  }
  const close = () => (closing ??= pipe.close().then(closeReceipt));
  async function request(name, select) {
    if (busy) throw new E("busy");
    if (pipe.closed) throw pipe.lastFailure ?? new E("closed");
    busy = true;
    try {
      return select(await pipe.request(name));
    } catch (error) {
      error.closeResult = await close();
      throw error;
    } finally {
      busy = false;
    }
  }
  return Object.freeze({
    headerVersion: "13.1.0",
    source: o.source,
    runtime: result.runtime,
    connection: Object.freeze(result.connection),
    get closed() {
      return pipe.closed;
    },
    read: () =>
      request("read", (value) =>
        value === null ? null : captureClariusCastEvent(value, o),
      ),
    probeInfo: () =>
      request("probeInfo", (value) => {
        const v = nativeObject(
          value,
          ["version", "elements", "pitch", "radius", "frequency"],
          E,
        );
        if (Object.keys(v).length !== 5) throw new E("format");
        for (const k of Object.keys(v)) integer(v[k], -2147483648, 2147483647);
        return Object.freeze(v);
      }),
    status: () =>
      request("status", (value) => {
        const keys = [
            "received",
            "delivered",
            "retainedReadings",
            "retainedBytes",
            "reservedReadings",
            "reservedBytes",
            "highReadings",
            "highBytes",
            "connected",
          ],
          v = nativeObject(value, keys, E);
        if (Object.keys(v).length !== keys.length) throw new E("format");
        for (const k of keys)
          integer(v[k], k === "connected" ? -1 : 0, Number.MAX_SAFE_INTEGER);
        if (
          v.retainedReadings > o.maxBufferedReadings ||
          v.retainedBytes > o.maxBufferedBytes
        )
          throw new E("capacity");
        return Object.freeze(v);
      }),
    stats: () => Object.freeze({ ...pipe.stats(), pendingOperation: busy }),
    close,
  });
}
/** Inert device tree: the selected SDK starts only on .start({}). Setup cannot override a pinned host/address/key. */
export function clariusCastNativeDevice(input) {
  if (Object.hasOwn(input ?? {}, "signal")) throw new E("input");
  const o = pin(input, "init");
  return clariusCastSourceDevice({
    connect: (setup, signal) => {
      nativeObject(setup, [], E);
      return openClariusCast({ ...o, signal });
    },
  });
}
