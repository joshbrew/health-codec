import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { createSource } from "health-codec";
import {
  TobiiProError,
  tobiiProInteger,
  tobiiProSelection,
  validateTobiiProMetadata,
  snapshotTobiiProBatch,
  tobiiProSourceDevice,
  tobiiProControlPolicy,
} from "health-codec/local/tobii-pro";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
import { tobiiProControlClient } from "./control-client.mjs";
const leases = new Set();
const text = (s, max = 4096) =>
  typeof s === "string" &&
  s.length > 0 &&
  s.length <= max &&
  !/[\x00-\x1f\x7f]/.test(s);
const keys = new Set([
  "pythonExecutable",
  "bridgePath",
  "address",
  "serial",
  "source",
  "streams",
  "controls",
  "maxBufferedRecords",
  "maxBufferedBytes",
  "batchRecords",
  "leaseMs",
  "timeoutMs",
  "closeTimeoutMs",
  "signal",
]);
/** Pure option pinning;registration never starts Python,imports the SDK or touches hardware. */
function pin(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Reflect.ownKeys(input).some(
      (k) =>
        typeof k !== "string" ||
        !keys.has(k) ||
        !Object.getOwnPropertyDescriptor(input, k)?.enumerable ||
        input[k] === undefined,
    ) ||
    !text(input.pythonExecutable) ||
    !isAbsolute(input.pythonExecutable) ||
    !text(input.address, 2048) ||
    !/^tet-(tcp|usb):\/\/\S+$/.test(input.address) ||
    !text(input.serial, 256) ||
    (input.bridgePath !== undefined &&
      (!text(input.bridgePath) || !isAbsolute(input.bridgePath)))
  )
    throw new TobiiProError("input");
  const source = createSource(input.source);
  if (source.transport !== "native") throw new TobiiProError("input");
  if (
    input.signal !== undefined &&
    (!input.signal ||
      typeof input.signal.aborted !== "boolean" ||
      typeof input.signal.addEventListener !== "function" ||
      typeof input.signal.removeEventListener !== "function")
  )
    throw new TobiiProError("input");
  return Object.freeze({
    ...input,
    source,
    streams: tobiiProSelection(input.streams ?? ["gaze"]),
    controls: tobiiProControlPolicy(input.controls ?? []),
    maxBufferedRecords: tobiiProInteger(
      input.maxBufferedRecords ?? 1024,
      1,
      8192,
    ),
    maxBufferedBytes: tobiiProInteger(
      input.maxBufferedBytes ?? 8388608,
      4096,
      16777216,
    ),
    batchRecords: tobiiProInteger(input.batchRecords ?? 64, 1, 64),
    leaseMs: tobiiProInteger(input.leaseMs ?? 30000, 1000, 60000),
    timeoutMs: tobiiProInteger(input.timeoutMs ?? 10000, 1, 120000),
    closeTimeoutMs: tobiiProInteger(input.closeTimeoutMs ?? 2000, 1, 30000),
  });
}
/** Explicit isolated SDK helper. Exact host serial/address selection,no discovery/reconnect/calibration/control side effects.
 * SDK2.1.0/Python/driver are installed separately by the host. Only this owned helper is terminated after a bounded cleanup grace.
 */
export function createTobiiPro(input) {
  const o = pin(input);
  if (o.signal?.aborted) throw new TobiiProError("aborted");
  const key = "tobii-pro:" + o.serial;
  if (leases.has(key)) throw new TobiiProError("ownership");
  leases.add(key);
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
      maxBytes: 8388608,
      Error: TobiiProError,
      onExit: () => leases.delete(key),
    });
  } catch {
    leases.delete(key);
    throw new TobiiProError("backend-missing");
  }
  let metadata, lastFailure;
  const sequences = new Map();
  const admitMetadata = (value) => {
    metadata = validateTobiiProMetadata(value, o.serial, o.address, o.streams);
    if (
      metadata.maxBufferedRecords !== o.maxBufferedRecords ||
      metadata.maxBufferedBytes !== o.maxBufferedBytes ||
      metadata.batchRecords !== o.batchRecords ||
      JSON.stringify(metadata.controlPolicy) !== JSON.stringify(o.controls)
    )
      throw new TobiiProError("format");
  };
  const ready = pipe
    .request("init", {
      address: o.address,
      serial: o.serial,
      streams: o.streams,
      controls: o.controls,
      maxBufferedRecords: o.maxBufferedRecords,
      maxBufferedBytes: o.maxBufferedBytes,
      batchRecords: o.batchRecords,
      leaseMs: o.leaseMs,
    })
    .then((value) => {
      admitMetadata(value);
    })
    .catch((e) => {
      lastFailure = e;
      void pipe.close();
      throw e;
    });
  void ready.catch(() => {});
  const decodeFailure = (result) => {
    if (result?.failure) {
      const code = result.failure.code;
      if (!["capacity", "device", "format"].includes(code))
        throw new TobiiProError("format");
      let record;
      if (result.failure.record !== null) {
        const s = result.failure.record?.stream;
        if (!["notifications", "streamErrors"].includes(s))
          throw new TobiiProError("format");
        record = snapshotTobiiProBatch(
          { source: o.source, stream: s, records: [result.failure.record] },
          s,
          o.source,
          1,
          262144,
        ).records[0];
      }
      throw new TobiiProError(code, undefined, record);
    }

    return result;
  };
  const controls = tobiiProControlClient({
    ready,
    pipe,
    policy: o.controls,
    decodeFailure,
    onFailure: (e) => {
      lastFailure = e;
      void pipe.close();
    },
  });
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
      if (!metadata || pipe.closed) throw new TobiiProError("closed");
      return structuredClone(metadata);
    },
    async read(stream) {
      if (!o.streams.includes(stream)) throw new TobiiProError("input");
      await ready;
      const result = await pipe.request("read", { stream });
      if (result === null) return null;
      try {
        decodeFailure(result);
        const b = snapshotTobiiProBatch(
          { ...result, source: o.source },
          stream,
          o.source,
          o.batchRecords,
        );
        if (b.records[0].sequence <= (sequences.get(stream) ?? -1))
          throw new TobiiProError("format");
        sequences.set(stream, b.records.at(-1).sequence);
        return b;
      } catch (e) {
        lastFailure = e;
        void pipe.close();
        throw e;
      }
    },
    async close() {
      const r = await pipe.close();
      metadata = undefined;
      sequences.clear();
      return {
        forced:
          r.forced ||
          r.subscriptionsStopped !== true ||
          r.calibrationLeft !== true,
        calibrationLeft: r.calibrationLeft === true,
        calibrationWasActive: r.calibrationWasActive === true,
        processExited: r.processExited,
        subscriptionsStopped: r.subscriptionsStopped === true,
        ...(lastFailure
          ? {
              failure: {
                code: lastFailure.code,
                ...(lastFailure.nativeRecord
                  ? { nativeRecord: lastFailure.nativeRecord }
                  : {}),
              },
            }
          : {}),
      };
    },
    stats: pipe.stats,
  });
}
/** Familiar getGaze/getPupil plus selected auxiliary/video and profile. All SDK/backend/source/stream choices are pinned at registration. */
export function tobiiProDevice(input) {
  const o = pin(input);
  if (Object.hasOwn(input, "signal")) throw new TobiiProError("input");
  return tobiiProSourceDevice({
    source: o.source,
    serial: o.serial,
    address: o.address,
    streams: o.streams,
    connect: (signal) => createTobiiPro({ ...o, signal }),
  });
}
