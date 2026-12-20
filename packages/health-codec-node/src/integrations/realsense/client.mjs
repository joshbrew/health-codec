import { fileURLToPath } from "node:url";
import {
  RealSenseError,
  realSenseSource,
  realSenseSelections,
  realSenseObject,
  realSenseArray,
  realSenseInteger,
  realSenseText,
  validateRealSenseDescriptor,
  validateRealSenseBatch,
  realSenseSourceDevice,
  realSenseSelection,
} from "health-codec/local/realsense";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
import { controlClient, writableOptions } from "./control-client.mjs";
import {
  absolutePath,
  recordingOptions,
  playbackOptions,
  playbackFile,
  recordingStore,
} from "./files.mjs";
const leases = new Set();
function runtime(input, operation) {
  try {
    const o = realSenseObject(input);
    const common = [
      "pythonExecutable",
      "bridgePath",
      "timeoutMs",
      "closeTimeoutMs",
      "leaseMs",
      "signal",
    ];
    const allowed =
      operation === "discover"
        ? common
        : operation === "inspect"
          ? [...common, "serial", "sensorIndex", "offset", "limit", "playback"]
          : [
              ...common,
              "source",
              "serial",
              "streams",
              "metadata",
              "maxBufferedRecords",
              "maxBufferedBytes",
              "maxFrameBytes",
              "batchRecords",
              "batchBytes",
              "writableOptions",
              "recording",
              "playback",
            ];
    if (Object.keys(o).some((k) => !allowed.includes(k)))
      throw new RealSenseError("input");
    if (
      !absolutePath(o.pythonExecutable) ||
      (o.bridgePath !== undefined && !absolutePath(o.bridgePath)) ||
      (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    )
      throw new RealSenseError("input");
    const n = (key, def, min, max) => realSenseInteger(o[key] ?? def, min, max);
    const pinned = {
      ...o,
      operation,
      leaseMs: n("leaseMs", 30000, 1000, 60000),
      timeoutMs: n("timeoutMs", 10000, 1, 120000),
      closeTimeoutMs: n("closeTimeoutMs", 2000, 1, 30000),
    };
    if (
      operation !== "discover" &&
      (typeof o.serial !== "string" ||
        !o.serial.length ||
        o.serial.length > 256 ||
        /[\x00-\x1f\x7f]/.test(o.serial))
    )
      throw new RealSenseError("input");
    if (o.playback !== undefined) pinned.playback = playbackOptions(o.playback);
    if (operation === "connect") {
      pinned.writableOptions = writableOptions(o.writableOptions);
      if (o.recording !== undefined)
        pinned.recording = recordingOptions(o.recording);
      if (
        pinned.playback &&
        (pinned.recording || pinned.writableOptions.length)
      )
        throw new RealSenseError("input");
      pinned.source = realSenseSource(o.source);
      pinned.streams = realSenseSelections(o.streams);
      if (
        pinned.writableOptions.some(
          (p) => !pinned.streams.some((s) => s.sensorIndex === p.sensorIndex),
        )
      )
        throw new RealSenseError("input");
      pinned.metadata = Object.freeze(
        realSenseArray(o.metadata ?? [], 64).map((i) =>
          realSenseInteger(i, 0, 255),
        ),
      );
      if (new Set(pinned.metadata).size !== pinned.metadata.length)
        throw new RealSenseError("input");
      Object.assign(pinned, {
        maxBufferedRecords: n("maxBufferedRecords", 128, 1, 8192),
        maxBufferedBytes: n("maxBufferedBytes", 16777216, 4096, 134217728),
        maxFrameBytes: n("maxFrameBytes", 8388608, 1, 33554432),
        batchRecords: n("batchRecords", 16, 1, 32),
        batchBytes: n("batchBytes", 4194304, 4096, 33554432),
      });
    } else if (operation === "inspect")
      Object.assign(pinned, {
        sensorIndex: n("sensorIndex", 0, 0, 15),
        offset: n("offset", 0, 0, 8192),
        limit: n("limit", 128, 1, 256),
      });
    return Object.freeze(pinned);
  } catch {
    throw new RealSenseError("input");
  }
}
function launch(o, onExit) {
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
    maxBytes: 67108864,
    Error: RealSenseError,
    onExit,
  });
}
function init(o) {
  const args = { ...o };
  delete args.pythonExecutable;
  delete args.bridgePath;
  delete args.signal;
  delete args.source;
  return args;
}
function receipt(r, lastFailure, exit) {
  return Object.freeze({
    forced:
      r.forced ||
      exit?.code !== 0 ||
      exit?.signal !== null ||
      r.sensorsStopped !== true ||
      r.sensorsClosed !== true ||
      r.callbacksReleased !== true,
    processExited: r.processExited,
    exitCode: exit?.code ?? null,
    signal: exit?.signal ?? null,
    sensorsStopped: r.sensorsStopped === true,
    sensorsClosed: r.sensorsClosed === true,
    callbacksReleased: r.callbacksReleased === true,
    ...(lastFailure
      ? {
          failure: {
            code: lastFailure.code,
            ...(lastFailure.nativeNotification
              ? { nativeNotification: lastFailure.nativeNotification }
              : {}),
          },
        }
      : {}),
  });
}
/** Explicit owned direct callbacks;optional host-pinned playback/recording and scalar option grants. */
export function createRealSense(input) {
  const o = runtime(input, "connect");
  if (o.signal?.aborted) throw new RealSenseError("aborted");
  const playback = o.playback ? playbackFile(o.playback) : undefined;
  const lease = playback ? `file:${playback.path}` : `serial:${o.serial}`;
  if (leases.has(lease)) throw new RealSenseError("ownership");
  const store = o.recording ? recordingStore(o.recording) : undefined;
  leases.add(lease);
  let pipe, processExit;
  try {
    pipe = launch(o, (status) => {
      processExit = status;
      leases.delete(lease);
    });
  } catch {
    leases.delete(lease);
    throw new RealSenseError("backend-missing");
  }
  let closing;
  let metadata,
    lastFailure,
    last = -1,
    records = 0;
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
      metadata = validateRealSenseDescriptor(v, o.serial, o.streams);
      if (
        metadata.acquisition !==
        (o.playback ? "playback" : o.recording ? "recording" : "live")
      )
        throw new RealSenseError("ownership");
    })
    .catch(failed);
  void ready.catch(() => {});
  const controls = controlClient({ pipe, ready, options: o, failed });
  return Object.freeze({
    ...controls,
    source: o.source,
    ready,
    get closed() {
      return pipe.closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    metadata() {
      if (!metadata || pipe.closed) throw new RealSenseError("closed");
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
        if (value.fault) {
          const f = realSenseObject(value.fault, ["code", "notification"]);
          if (
            ![
              "capacity",
              "device",
              "ownership",
              "format",
              "backend-version",
            ].includes(f.code)
          )
            throw new RealSenseError("format");
          let note;
          if (f.notification !== null) {
            const b = validateRealSenseBatch(
              { source: o.source, records: [f.notification] },
              o.source,
              o.streams,
            );
            if (b.records[0].kind !== "notification")
              throw new RealSenseError("format");
            note = b.records[0];
          }
          throw new RealSenseError(f.code, undefined, note);
        }
        const b = validateRealSenseBatch(
          { ...value, source: o.source },
          o.source,
          o.streams,
          Math.max(o.batchBytes, o.maxFrameBytes + 131072, 148480),
        );
        if (
          b.records.length > o.batchRecords ||
          b.records[0].sequence <= last ||
          b.records.some(
            (r) =>
              r.kind !== "notification" && r.bytes.byteLength > o.maxFrameBytes,
          )
        )
          throw new RealSenseError("format");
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
        const nativeClose = await pipe.close();
        await ready.catch(() => {});
        const r = receipt(nativeClose, lastFailure, processExit);
        metadata = undefined;
        if (!store) return r;
        const recording = await store.finish(
          !r.forced &&
            r.processExited &&
            !lastFailure &&
            !nativeClose.operationFailed &&
            processExit?.code === 0 &&
            processExit?.signal === null,
        );
        return Object.freeze({
          ...r,
          forced: r.forced || recording.status !== "published",
          recording,
        });
      })());
    },
  });
}
/** Inert registration. Host source/serial/exact streams and resource policy cannot be replaced through common setup. */
export function realSenseDevice(input) {
  const o = runtime(input, "connect");
  if (Object.hasOwn(input, "signal")) throw new RealSenseError("input");
  const { operation, ...options } = o;
  return realSenseSourceDevice({
    source: o.source,
    serial: o.serial,
    streams: o.streams,
    connect: (signal) => createRealSense({ ...options, signal }),
  });
}
function cameraInfo(value) {
  const o = realSenseObject(value);
  if (Object.keys(o).length > 64) throw new RealSenseError("capacity");
  return Object.fromEntries(
    Object.entries(o).map(([k, v]) => [
      realSenseText(k, 256),
      realSenseText(v),
    ]),
  );
}
async function inspect(input, operation) {
  const o = runtime(input, operation);
  if (o.signal?.aborted) throw new RealSenseError("aborted");
  const playback = o.playback ? playbackFile(o.playback) : undefined;
  let processExit;
  const pipe = launch(o, (status) => {
    processExit = status;
  });
  try {
    const v = await pipe.request("init", {
      ...init(o),
      ...(playback ? { playback } : {}),
    });
    let out;
    if (operation === "discover") {
      const r = realSenseObject(v, ["sdkVersion", "devices"]);
      if (r.sdkVersion !== "2.59.1.11053")
        throw new RealSenseError("backend-version");
      out = {
        sdkVersion: r.sdkVersion,
        devices: realSenseArray(r.devices, 64).map(cameraInfo),
      };
    } else {
      const r = realSenseObject(v, [
        "acquisition",
        "sdkVersion",
        "serial",
        "deviceInfo",
        "sensorCount",
        "sensorIndex",
        "offset",
        "total",
        "profiles",
      ]);
      if (
        r.sdkVersion !== "2.59.1.11053" ||
        r.acquisition !== (o.playback ? "playback" : "live") ||
        r.serial !== o.serial ||
        r.sensorIndex !== o.sensorIndex ||
        r.offset !== o.offset
      )
        throw new RealSenseError("ownership");
      realSenseInteger(r.sensorCount, 1, 16);
      if (o.sensorIndex >= r.sensorCount) throw new RealSenseError("format");
      realSenseInteger(r.total, 0, 8192);
      const profiles = realSenseArray(r.profiles, o.limit).map((p) => {
        const x = realSenseObject(p, [
          "uniqueId",
          "nativeStream",
          "nativeFormat",
          "index",
          "fps",
          "selection",
        ]);
        for (const k of ["uniqueId", "index", "fps"]) realSenseInteger(x[k]);
        for (const k of ["nativeStream", "nativeFormat"]) {
          const e = realSenseObject(x[k], ["id", "name"]);
          realSenseInteger(e.id);
          realSenseText(e.name, 256);
        }
        const selection =
          x.selection === null ? null : realSenseSelection(x.selection);
        if (
          selection &&
          (selection.sensorIndex !== o.sensorIndex ||
            selection.index !== x.index ||
            selection.fps !== x.fps)
        )
          throw new RealSenseError("ownership");
        return {
          ...x,
          selection,
        };
      });
      if (
        profiles.length !== Math.max(0, Math.min(o.limit, r.total - o.offset))
      )
        throw new RealSenseError("format");
      out = { ...r, deviceInfo: cameraInfo(r.deviceInfo), profiles };
    }
    const close = receipt(await pipe.close(), undefined, processExit);
    if (close.forced || !close.processExited)
      throw new RealSenseError("backend");
    return Object.freeze({ ...out, close });
  } finally {
    await pipe.close();
  }
}
/** Finite SDK order device info only;no sensor open/ownership or source association. */
export const findRealSenseDevices = (input) => inspect(input, "discover");
/** One exact sensor profile page. No stream opened;unsupported formats remain raw descriptors with selection:null. */
export const inspectRealSense = (input) => inspect(input, "inspect");
