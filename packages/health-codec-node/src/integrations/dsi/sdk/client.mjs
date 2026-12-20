import { readFileSync } from "node:fs";
import { createSource } from "health-codec";
import {
  dsiSdkSourceDevice,
  validateDsiSdkMetadata,
  validateDsiSdkChunk,
} from "health-codec/local/dsi/sdk";
import { coordinateNativeRequests } from "../../../transports/process/native-requests.mjs";
import {
  nativeObject as object,
  nativeInteger as integer,
  nativeList as list,
} from "../../../transports/process/native-validation.mjs";
import {
  DsiSdkNativeError as E,
  pinDsiRuntimeOptions,
  validateDsiRuntimeReport,
} from "./runtime.mjs";
import { openDsiOwner } from "./owner.mjs";
let exports;
const nativeNames = () =>
  (exports ??= Object.keys(
    JSON.parse(readFileSync(new URL("./abi.json", import.meta.url), "utf8"))
      .acquisitionFunctions,
  ));
const base = [
  "pythonExecutable",
  "libraryPath",
  "librarySha256",
  "expectedApiVersion",
  "bridgePath",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
];
function pin(input) {
  const v = object(
      input,
      [
        ...base,
        "source",
        "port",
        "expectedSerial",
        "expectedSampleRateHz",
        "expectedFilterMode",
        "montage",
        "reference",
        "autoswap",
        "signalBufferSeconds",
        "impedanceBufferSeconds",
        "queueSamples",
        "batchSamples",
        "firstDataTimeoutMs",
        "leaseMs",
        "maxValues",
        "maxRetainedBytes",
      ],
      E,
    ),
    o = {
      ...v,
      ...pinDsiRuntimeOptions(
        Object.fromEntries(Object.entries(v).filter(([k]) => base.includes(k))),
      ),
    };
  if (o.expectedApiVersion !== "1.13.1") throw new E("backend-version");
  for (const k of ["port", "montage", "reference"])
    if (
      typeof o[k] !== "string" ||
      o[k].length > 256 ||
      o[k].length < (k === "reference" ? 0 : 1) ||
      /[^\x20-\x7e]/.test(o[k])
    )
      throw new E("input");
  if (typeof o.autoswap !== "boolean") throw new E("input");
  for (const [k, min, max] of [
    ["expectedSerial", 0, 4294967295],
    ["expectedFilterMode", -2147483648, 2147483647],
    ["queueSamples", 1, 4096],
    ["batchSamples", 1, 4096],
    ["firstDataTimeoutMs", 1, 120000],
    ["leaseMs", 1000, 60000],
    ["maxValues", 1, 524288],
    ["maxRetainedBytes", 1024, 67108864],
  ])
    o[k] = integer(
      o[k] ??
        {
          queueSamples: 1024,
          batchSamples: 128,
          firstDataTimeoutMs: 5000,
          leaseMs: 30000,
          maxValues: 262144,
          maxRetainedBytes: 8388608,
        }[k],
      min,
      max,
      E,
    );
  if (o.batchSamples > o.queueSamples) throw new E("input");
  for (const [k, min, max] of [
    ["expectedSampleRateHz", 0.000001, 1000000],
    ["signalBufferSeconds", 0.001, 60],
    ["impedanceBufferSeconds", 0.001, 60],
  ])
    if (
      typeof o[k] !== "number" ||
      !Number.isFinite(o[k]) ||
      o[k] < min ||
      o[k] > max
    )
      throw new E("input");
  const s = object(
    o.source,
    ["targetUserId", "connectionId", "deviceId", "transport"],
    E,
  );
  if (Object.keys(s).length !== 4) throw new E("input");
  for (const v of Object.values(s))
    if (
      typeof v !== "string" ||
      !v.length ||
      v.length > 256 ||
      /[\x00-\x1f\x7f]/.test(v)
    )
      throw new E("input");
  o.source = createSource(s);
  return Object.freeze(o);
}
export function nativeStatus(value, meta) {
  const s = object(
    value,
    [
      "isConnected",
      "secondsSinceConnection",
      "bufferedSamples",
      "overflowedSamples",
      "channels",
    ],
    E,
  );
  const size = (v) => {
    if (typeof v !== "bigint" || v < 0n || v > 18446744073709551615n)
      throw new E("format");
    return v;
  };
  integer(s.isConnected, -2147483648, 2147483647, E);
  if (typeof s.secondsSinceConnection !== "number") throw new E("format");
  size(s.bufferedSamples);
  size(s.overflowedSamples);
  const channels = list(
    s.channels,
    meta.channels.length,
    meta.channels.length,
    E,
  ).map((v, i) => {
    const c = object(
      v,
      [
        "channelIndex",
        "capacitySamples",
        "bufferedSamples",
        "overflowedSamples",
      ],
      E,
    );
    if (c.channelIndex !== i) throw new E("format");
    for (const k of ["capacitySamples", "bufferedSamples", "overflowedSamples"])
      size(c[k]);
    return c;
  });
  return { ...s, channels };
}
/** Explicit C owner. Acknowledged start plus a first nonempty callback is the readiness barrier. */
export function createDsiSdk(input) {
  const o = pin(input);
  if (o.signal?.aborted) throw new E("aborted");
  const pipe = openDsiOwner(o);
  const c = coordinateNativeRequests(pipe, E),
    {
      pythonExecutable,
      bridgePath,
      signal,
      timeoutMs,
      closeTimeoutMs,
      ...args
    } = o;
  let metadata, runtime, sequence, closing;
  const ready = c.initialize("init", args, (v) => {
    const r = object(v, ["runtime", "metadata", "boundAcquisitionExports"], E);
    runtime = validateDsiRuntimeReport(r.runtime, o);
    const names = list(r.boundAcquisitionExports, 50, 50, E),
      expected = nativeNames();
    if (new Set(names).size !== 50 || names.some((n) => !expected.includes(n)))
      throw new E("backend-version");
    metadata = validateDsiSdkMetadata(r.metadata, o.source);
    if (
      metadata.serialNumber !== o.expectedSerial ||
      metadata.sampleRateHz !== o.expectedSampleRateHz ||
      metadata.filterMode !== o.expectedFilterMode
    )
      throw new E("ownership");
    return { metadata };
  });
  const owned = () => {
    if (!metadata || c.closed) throw new E("closed");
    return metadata;
  };
  return Object.freeze({
    source: o.source,
    ready,
    get closed() {
      return c.closed;
    },
    get lastFailure() {
      return c.lastFailure;
    },
    read: () =>
      c.read((v) => {
        if (v === null) return null;
        const result = validateDsiSdkChunk(
          v,
          metadata,
          {
            maxSamples: o.batchSamples,
            maxValues: o.maxValues,
            maxRetainedBytes: o.maxRetainedBytes,
          },
          sequence,
        );
        sequence = result.sequence;
        return result;
      }),
    metadata: () => structuredClone(owned()),
    runtime: () => {
      owned();
      return structuredClone(runtime);
    },
    getStatus: () => c.request("getStatus", (v) => nativeStatus(v, metadata)),
    stats: () => c.stats(),
    close: () =>
      (closing ??= c.close().then((r) => ({
        ...r,
        forced:
          r.forced ||
          r.callbackDetached !== true ||
          r.acquisitionStopAcknowledged !== true ||
          r.disconnected !== true ||
          r.handleClosed !== true,
        standaloneRecordingStopped: false,
      }))),
  });
}
/** Inert common device definition. Host paths,port,montage,identity and buffer choices are pinned before setup. */
export function dsiSdkDevice(selection, input) {
  const o = pin(input);
  if (Object.hasOwn(input, "signal")) throw new E("input");
  return dsiSdkSourceDevice(selection, {
    source: o.source,
    maxSamples: o.batchSamples,
    maxValues: o.maxValues,
    maxRetainedBytes: o.maxRetainedBytes,
    connect: (signal) => createDsiSdk({ ...o, signal }),
  });
}
