import { fileURLToPath } from "node:url";
import { isAbsolute } from "node:path";
import {
  OrbbecError,
  orbbecObject,
  orbbecArray,
  orbbecInteger,
  orbbecSelections,
  orbbecSelection,
  orbbecSource,
  orbbecDeviceInfo,
  orbbecEnum,
  validateOrbbecDescriptor,
  validateOrbbecBatch,
  orbbecSourceDevice,
} from "health-codec/local/orbbec";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
import { controlClient, writableProperties } from "./control-client.mjs";
import {
  networkOptions,
  playbackOptions,
  playbackFile,
  recordingOptions,
  recordingStore,
} from "./files.mjs";
const leases = new Set();
function runtime(input, operation) {
  try {
    const o = orbbecObject(input),
      common = [
        "sdk",
        "binding",
        "pythonExecutable",
        "bridgePath",
        "configPath",
        "networkDevices",
        "timeoutMs",
        "closeTimeoutMs",
        "leaseMs",
        "signal",
      ],
      allowed =
        operation === "discover"
          ? common
          : operation === "inspect"
            ? [
                ...common,
                "serial",
                "sensorIndex",
                "offset",
                "limit",
                "network",
                "playback",
              ]
            : [
                ...common,
                "serial",
                "source",
                "streams",
                "metadata",
                "rawMetadata",
                "maxFrameBytes",
                "maxBufferedRecords",
                "maxBufferedBytes",
                "batchRecords",
                "batchBytes",
                "network",
                "recording",
                "playback",
                "writableProperties",
              ];
    if (
      Object.keys(o).some((k) => !allowed.includes(k)) ||
      !["v1", "v2"].includes(o.sdk)
    )
      throw new OrbbecError("input");
    const path = (v) =>
      typeof v === "string" &&
      v.length > 0 &&
      v.length <= 4096 &&
      isAbsolute(v) &&
      !/[\x00-\x1f\x7f]/.test(v);
    if (
      !path(o.pythonExecutable) ||
      (o.bridgePath !== undefined && !path(o.bridgePath)) ||
      (o.configPath !== undefined && !path(o.configPath)) ||
      (o.signal !== undefined && !(o.signal instanceof AbortSignal)) ||
      (o.networkDevices !== undefined && typeof o.networkDevices !== "boolean")
    )
      throw new OrbbecError("input");
    let binding;
    if (o.sdk === "v1") {
      const b = orbbecObject(o.binding, ["path", "sha256"]);
      if (
        !path(b.path) ||
        typeof b.sha256 !== "string" ||
        !/^[a-f0-9]{64}$/.test(b.sha256)
      )
        throw new OrbbecError("input");
      binding = Object.freeze({ ...b });
      if (o.playback !== undefined || o.recording !== undefined)
        throw new OrbbecError("unsupported");
    } else if (o.binding !== undefined) throw new OrbbecError("input");
    const n = (key, def, min, max) => orbbecInteger(o[key] ?? def, min, max),
      p = {
        ...o,
        operation,
        ...(binding ? { binding } : {}),
        networkDevices: o.networkDevices ?? false,
        timeoutMs: n("timeoutMs", 10000, 1, 120000),
        closeTimeoutMs: n("closeTimeoutMs", 2000, 1, 30000),
        leaseMs: n("leaseMs", 30000, 1000, 60000),
      };
    if (
      operation !== "discover" &&
      (typeof o.serial !== "string" ||
        !o.serial.length ||
        o.serial.length > 256 ||
        /[\x00-\x1f\x7f]/.test(o.serial))
    )
      throw new OrbbecError("input");
    if (o.network !== undefined) p.network = networkOptions(o.network);
    if (o.playback !== undefined) p.playback = playbackOptions(o.playback);
    if (
      p.playback &&
      (p.network || o.configPath !== undefined || o.networkDevices === true)
    )
      throw new OrbbecError("input");
    if (operation === "connect") {
      p.writableProperties = writableProperties(o.writableProperties);
      if (o.recording !== undefined)
        p.recording = recordingOptions(o.recording);
      if (p.playback && (p.recording || p.writableProperties.length))
        throw new OrbbecError("input");
      p.source = orbbecSource(o.source);
      p.streams = orbbecSelections(o.streams);
      p.metadata = Object.freeze(
        orbbecArray(o.metadata ?? [], 64).map((v) =>
          orbbecInteger(v, 0, 65535),
        ),
      );
      if (
        new Set(p.metadata).size !== p.metadata.length ||
        (o.rawMetadata !== undefined && typeof o.rawMetadata !== "boolean")
      )
        throw new OrbbecError("input");
      Object.assign(p, {
        rawMetadata: o.rawMetadata ?? false,
        maxFrameBytes: n("maxFrameBytes", 8388608, 1, 33554432),
        maxBufferedRecords: n("maxBufferedRecords", 128, 1, 8192),
        maxBufferedBytes: n("maxBufferedBytes", 16777216, 4096, 134217728),
        batchRecords: n("batchRecords", 16, 1, 32),
        batchBytes: n("batchBytes", 4194304, 4096, 33554432),
      });
    } else if (operation === "inspect")
      Object.assign(p, {
        sensorIndex: n("sensorIndex", 0, 0, 15),
        offset: n("offset", 0, 0, 8192),
        limit: n("limit", 128, 1, 256),
      });
    return Object.freeze(p);
  } catch {
    throw new OrbbecError("input");
  }
}
function launch(o, onExit) {
  return openWireProcess({
    executable: o.pythonExecutable,
    args: [
      "-u",
      "-B",
      o.bridgePath ??
        fileURLToPath(new URL(`./sdk-${o.sdk}/bridge.py`, import.meta.url)),
    ],
    signal: o.signal,
    timeoutMs: o.timeoutMs,
    closeTimeoutMs: o.closeTimeoutMs,
    maxBytes: 67108864,
    Error: OrbbecError,
    onExit,
  });
}
function init(o) {
  const p = { ...o };
  for (const k of ["pythonExecutable", "bridgePath", "signal", "source"])
    delete p[k];
  return p;
}
function receipt(r, exit, failure) {
  failure ??= [
    "format",
    "capacity",
    "device",
    "ownership",
    "input",
    "backend-version",
    "backend-missing",
  ].includes(r.failureCode)
    ? { code: r.failureCode }
    : undefined;
  return Object.freeze({
    forced:
      r.forced === true ||
      r.sensorsStopped !== true ||
      r.callbacksReleased !== true ||
      r.referencesReleased !== true ||
      exit?.code !== 0 ||
      exit?.signal !== null,
    processExited: r.processExited,
    sensorsStopped: r.sensorsStopped === true,
    callbacksReleased: r.callbacksReleased === true,
    referencesReleased: r.referencesReleased === true,
    exitCode: exit?.code ?? null,
    signal: exit?.signal ?? null,
    ...(failure ? { failure: { code: failure.code } } : {}),
  });
}
/** Isolated explicit SDK-v1/v2 direct sensor callbacks. No pipeline/default profile,filter or unit conversion;native scalar writes require exact host grants. */
export function createOrbbec(input) {
  const o = runtime(input, "connect");
  if (o.signal?.aborted) throw new OrbbecError("aborted");
  const playback = o.playback ? playbackFile(o.playback) : undefined;
  const lease = playback ? `file:${playback.path}` : `serial:${o.serial}`;
  if (leases.has(lease)) throw new OrbbecError("ownership");
  const store = o.recording ? recordingStore(o.recording) : undefined;
  leases.add(lease);
  let pipe, exit;
  try {
    pipe = launch(o, (status) => {
      exit = status;
      leases.delete(lease);
    });
  } catch {
    leases.delete(lease);
    throw new OrbbecError("backend-missing");
  }
  let metadata,
    lastFailure,
    last = -1,
    records = 0,
    closing;
  const failed = (e) => {
    lastFailure = e;
    void pipe.close();
    throw e;
  };
  const ready = pipe
    .request("init", {
      ...init(o),
      ...(playback ? { playback } : {}),
      ...(store
        ? {
            recording: {
              path: store.path,
              compression: o.recording.compression,
            },
          }
        : {}),
    })
    .then((v) => {
      metadata = validateOrbbecDescriptor(v, o.serial, o.streams);
      if (
        metadata.sdk !== o.sdk ||
        metadata.acquisition !==
          (o.playback ? "playback" : o.recording ? "recording" : "live")
      )
        throw new OrbbecError("ownership");
    })
    .catch(failed);
  void ready.catch(() => {});
  return Object.freeze({
    ...controlClient({ pipe, ready, options: o, failed }),
    source: o.source,
    ready,
    get closed() {
      return pipe.closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    metadata() {
      if (!metadata || pipe.closed) throw new OrbbecError("closed");
      return structuredClone(metadata);
    },
    async read() {
      await ready;
      let v;
      try {
        v = await pipe.request("read");
      } catch (e) {
        if (e.code === "busy") throw e;
        return failed(e);
      }
      if (v === null) return null;
      try {
        if (v.fault) {
          const f = orbbecObject(v.fault, ["code"]);
          if (!["format", "capacity", "device", "ownership"].includes(f.code))
            throw new OrbbecError("format");
          throw new OrbbecError(f.code);
        }
        const b = validateOrbbecBatch(
          { ...v, source: o.source },
          o.source,
          o.streams,
          Math.max(o.batchBytes, o.maxFrameBytes + 132096),
        );
        if (
          b.records.length > o.batchRecords ||
          b.records[0].sequence <= last ||
          b.records.some(
            (r) =>
              r.kind !== "state" &&
              r.kind !== "playback" &&
              r.bytes.length > o.maxFrameBytes,
          )
        )
          throw new OrbbecError("format");
        last = b.records.at(-1).sequence;
        records += b.records.length;
        return b;
      } catch (e) {
        return failed(e);
      }
    },
    stats: () => Object.freeze({ ...pipe.stats(), records }),
    close() {
      return (closing ??= (async () => {
        const r = await pipe.close();
        await ready.catch(() => {});
        metadata = undefined;
        const closed = receipt(r, exit, lastFailure);
        if (!store) return closed;
        const recording = await store.finish(
          !closed.forced &&
            closed.processExited &&
            !lastFailure &&
            !r.operationFailed,
        );
        return Object.freeze({
          ...closed,
          forced: closed.forced || recording.status !== "published",
          recording,
        });
      })());
    },
  });
}
/** Inert host-pinned registration. Common setup is empty;remote callers cannot substitute runtime/source/serial/profiles. */
export function orbbecDevice(input) {
  const o = runtime(input, "connect");
  if (Object.hasOwn(input, "signal")) throw new OrbbecError("input");
  const { operation, ...options } = o;
  return orbbecSourceDevice({
    source: o.source,
    serial: o.serial,
    streams: o.streams,
    connect: (signal) => createOrbbec({ ...options, signal }),
  });
}
async function inspect(input, operation) {
  const o = runtime(input, operation);
  if (o.signal?.aborted) throw new OrbbecError("aborted");
  const playback = o.playback ? playbackFile(o.playback) : undefined;
  const lease =
    operation === "inspect"
      ? playback
        ? `file:${playback.path}`
        : `serial:${o.serial}`
      : undefined;
  if (lease && leases.has(lease)) throw new OrbbecError("ownership");
  if (lease) leases.add(lease);
  let exit, pipe;
  try {
    pipe = launch(o, (status) => {
      exit = status;
      if (lease) leases.delete(lease);
    });
  } catch (e) {
    if (lease) leases.delete(lease);
    throw e;
  }
  try {
    const v = await pipe.request("init", {
      ...init(o),
      ...(playback ? { playback } : {}),
    });
    const r = orbbecObject(
      v,
      operation === "discover"
        ? ["sdk", "wrapperVersion", "sdkVersion", "devices"]
        : [
            "sdk",
            "wrapperVersion",
            "sdkVersion",
            "device",
            "acquisition",
            "sensorCount",
            "sensorIndex",
            "nativeSensor",
            "offset",
            "total",
            "profiles",
          ],
    );
    if (
      r.sdk !== o.sdk ||
      r.wrapperVersion !== (o.sdk === "v2" ? "2.1.3" : null) ||
      r.sdkVersion !== (o.sdk === "v2" ? "2.10.6" : "1.10.16")
    )
      throw new OrbbecError("backend-version");
    let result;
    if (operation === "discover")
      result = {
        ...r,
        devices: orbbecArray(r.devices, 64).map(orbbecDeviceInfo),
      };
    else {
      const device = orbbecDeviceInfo(r.device);
      orbbecInteger(r.sensorCount, 1, 16);
      orbbecInteger(r.total, 0, 8192);
      if (
        r.acquisition !== (o.playback ? "playback" : "live") ||
        device.serial !== o.serial ||
        r.sensorIndex !== o.sensorIndex ||
        r.offset !== o.offset ||
        r.sensorCount <= o.sensorIndex
      )
        throw new OrbbecError("ownership");
      const profiles = orbbecArray(r.profiles, o.limit).map((v) => {
        const p = orbbecObject(v, [
            "nativeStream",
            "nativeFormat",
            "selection",
          ]),
          s = p.selection === null ? null : orbbecSelection(p.selection);
        if (s && s.sensorIndex !== o.sensorIndex)
          throw new OrbbecError("ownership");
        return {
          nativeStream: orbbecEnum(p.nativeStream),
          nativeFormat: orbbecEnum(p.nativeFormat),
          selection: s,
        };
      });
      if (
        profiles.length !== Math.max(0, Math.min(o.limit, r.total - o.offset))
      )
        throw new OrbbecError("format");
      result = {
        ...r,
        device,
        nativeSensor: orbbecEnum(r.nativeSensor),
        profiles,
      };
    }
    const close = receipt(await pipe.close(), exit);
    if (close.forced || !close.processExited) throw new OrbbecError("backend");
    return Object.freeze({ ...result, close });
  } finally {
    await pipe.close();
  }
}
/** Finite device-list information without opening a device. SDK network enumeration defaults disabled. */
export const findOrbbecDevices = (input) => inspect(input, "discover");
/** Opens one selected device for a profile page,no stream started. Exclusive access argument exists only in SDK-v2. */
export const inspectOrbbec = (input) => inspect(input, "inspect");
