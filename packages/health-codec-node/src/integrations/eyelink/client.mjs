import { isAbsolute } from "node:path";
import { isIPv4 } from "node:net";
import { fileURLToPath } from "node:url";
import {
  EyeLinkError,
  eyeLinkSource,
  eyeLinkSchemas,
  eyeLinkEyeSchema,
  eyeLinkSourceDevice,
  snapshotEyeLinkProfile,
  snapshotEyeLinkBatch,
  eyeLinkGrants,
  eyeLinkControlObject,
} from "health-codec/local/eyelink";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
import { eyeLinkControlClient } from "./control-client.mjs";
const leases = new Set();
const keys = new Set([
  "source",
  "address",
  "pythonExecutable",
  "bridgePath",
  "recording",
  "batchRecords",
  "maxQueuedRecords",
  "leaseMs",
  "timeoutMs",
  "closeTimeoutMs",
  "signal",
  "controls",
  "edf",
  "graphicsModulePath",
]);
const integer = (v, lo, hi) => {
  if (!Number.isSafeInteger(v) || v < lo || v > hi)
    throw new EyeLinkError("input");
  return v;
};
const path = (v) =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= 4096 &&
  !/[\x00-\x1f\x7f]/.test(v) &&
  isAbsolute(v);
/** Pin only trusted host options; no process, runtime import or tracker access at registration. */
function pin(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new EyeLinkError("input");
  const o = {};
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (
      typeof k !== "string" ||
      !keys.has(k) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new EyeLinkError("input");
    o[k] = d.value;
  }
  if (
    !path(o.pythonExecutable) ||
    typeof o.address !== "string" ||
    !isIPv4(o.address) ||
    !["owned-link", "manual-link"].includes(o.recording) ||
    (o.bridgePath !== undefined && !path(o.bridgePath))
  )
    throw new EyeLinkError("input");
  const source = eyeLinkSource(o.source);
  const controls = eyeLinkGrants(o.controls ?? []);
  if (
    o.graphicsModulePath !== undefined &&
    (!path(o.graphicsModulePath) || !controls.includes("calibration"))
  )
    throw new EyeLinkError("input");
  let edf;
  if (o.edf !== undefined) {
    const e = eyeLinkControlObject(
      o.edf,
      ["remoteName", "localDirectory", "maxBytes"],
      ["remoteName", "localDirectory"],
    );
    if (
      !controls.includes("files") ||
      typeof e.remoteName !== "string" ||
      !/^[A-Z0-9_]{1,8}\.EDF$/.test(e.remoteName) ||
      !path(e.localDirectory)
    )
      throw new EyeLinkError("input");
    edf = Object.freeze({
      ...e,
      maxBytes: integer(e.maxBytes ?? 67108864, 1, 1073741824),
    });
  }
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new EyeLinkError("input");
  return Object.freeze({
    ...o,
    source,
    controls,
    ...(edf ? { edf } : {}),
    batchRecords: integer(o.batchRecords ?? 16, 1, 32),
    maxQueuedRecords: integer(o.maxQueuedRecords ?? 4096, 1, 16384),
    leaseMs: integer(o.leaseMs ?? 30000, 1000, 60000),
    timeoutMs: integer(o.timeoutMs ?? 10000, 1, 120000),
    closeTimeoutMs: integer(o.closeTimeoutMs ?? 2000, 1, 30000),
  });
}
/** Owned primary SDK link. busytest=1;no takeover, discovery, SDK defaults, filter/calibration/EDF changes or reconnect. */
export function createEyeLink(input) {
  const o = pin(input);
  if (o.signal?.aborted) throw new EyeLinkError("aborted");
  if (leases.has(o.address)) throw new EyeLinkError("ownership");
  leases.add(o.address);
  let pipe;
  try {
    pipe = openWireProcess({
      executable: o.pythonExecutable,
      args: [
        "-u",
        "-B",
        o.bridgePath ?? fileURLToPath(new URL("./bridge.py", import.meta.url)),
      ],
      signal: o.signal,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      maxBytes: 4194304,
      Error: EyeLinkError,
      onExit: () => leases.delete(o.address),
    });
  } catch {
    leases.delete(o.address);
    throw new EyeLinkError("backend-missing");
  }
  let metadata,
    lastFailure,
    last = -1,
    records = 0,
    lostMarkers = 0;
  const failed = (e) => {
    lastFailure = e;
    void pipe.close();
    throw e;
  };
  const ready = pipe
    .request("init", {
      address: o.address,
      recording: o.recording,
      batchRecords: o.batchRecords,
      maxQueuedRecords: o.maxQueuedRecords,
      leaseMs: o.leaseMs,
      schemas: eyeLinkSchemas,
      eyeSchema: eyeLinkEyeSchema,
      controls: o.controls,
      edf: o.edf ?? null,
      graphicsModulePath: o.graphicsModulePath ?? null,
    })
    .then((value) => {
      metadata = snapshotEyeLinkProfile(value, o.address);
      if (
        metadata.sdkVersion !== "2.2.596.0" ||
        metadata.pupilUnit !== "unknown"
      )
        throw new EyeLinkError("backend-version");
    })
    .catch(failed);
  void ready.catch(() => {});
  return Object.freeze({
    ...eyeLinkControlClient({ pipe, ready, options: o, failed }),
    source: o.source,
    ready,
    get closed() {
      return pipe.closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    metadata() {
      if (!metadata || pipe.closed) throw new EyeLinkError("closed");
      return structuredClone(metadata);
    },
    async read() {
      await ready;
      let value;
      try {
        value = await pipe.request("read");
      } catch (e) {
        if (e.code === "busy") throw e;
        return failed(e);
      }
      if (value === null) return null;
      try {
        const b = snapshotEyeLinkBatch(
          { ...value, source: o.source },
          o.source,
        );
        if (
          b.records.length > o.batchRecords ||
          b.records[0].sequence <= last ||
          b.records.some((r) => r.kind === "raw")
        )
          throw new EyeLinkError("format");
        last = b.records.at(-1).sequence;
        records += b.records.length;
        lostMarkers += b.records.filter((r) => r.kind === "lost").length;
        return b;
      } catch (e) {
        return failed(e);
      }
    },
    stats: () => Object.freeze({ ...pipe.stats(), records, lostMarkers }),
    async close() {
      const r = await pipe.close();
      metadata = undefined;
      return Object.freeze({
        forced:
          r.forced ||
          r.recordingStopped !== true ||
          r.connectionClosed !== true ||
          r.edfClosed !== true ||
          r.graphicsClosed !== true,
        processExited: r.processExited,
        recordingStopped: r.recordingStopped === true,
        recordingWasStarted: r.recordingWasStarted === true,
        connectionClosed: r.connectionClosed === true,
        edfClosed: r.edfClosed === true,
        edfCloseStatus: Number.isSafeInteger(r.edfCloseStatus)
          ? r.edfCloseStatus
          : null,
        graphicsClosed: r.graphicsClosed === true,
        connectionCloseStatus: Number.isSafeInteger(r.connectionCloseStatus)
          ? r.connectionCloseStatus
          : null,
        ...(lastFailure
          ? {
              failure: {
                code: lastFailure.code,
                ...(lastFailure.nativeStatus !== undefined
                  ? { nativeStatus: lastFailure.nativeStatus }
                  : {}),
              },
            }
          : {}),
      });
    },
  });
}
/** Four-line host workflow through the existing common API;native read/metadata/diagnostics stay at .api.connection(). */
export function eyeLinkDevice(input) {
  const o = pin(input);
  if (Object.hasOwn(input, "signal")) throw new EyeLinkError("input");
  return eyeLinkSourceDevice({
    source: o.source,
    address: o.address,
    connect: (signal) => createEyeLink({ ...o, signal }),
  });
}
