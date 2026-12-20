import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import {
  TobiiProError,
  tobiiProInteger,
  validateTobiiProDiscovery,
} from "health-codec/local/tobii-pro";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
/** Explicit finite SDK enumeration. Never picks the first result,claims a tracker or changes/subscribes/calibrates a device. */
export async function findTobiiPro(input) {
  const keys = [
    "pythonExecutable",
    "bridgePath",
    "timeoutMs",
    "closeTimeoutMs",
    "signal",
    "maxDevices",
  ];
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Reflect.ownKeys(input).some(
      (k) =>
        typeof k !== "string" ||
        !keys.includes(k) ||
        !Object.getOwnPropertyDescriptor(input, k)?.enumerable ||
        input[k] === undefined,
    )
  )
    throw new TobiiProError("input");
  const path = (v) =>
    typeof v === "string" &&
    v.length > 0 &&
    v.length <= 4096 &&
    !/[\x00-\x1f\x7f]/.test(v) &&
    isAbsolute(v);
  if (
    !path(input.pythonExecutable) ||
    (input.bridgePath !== undefined && !path(input.bridgePath))
  )
    throw new TobiiProError("input");
  const signal = input.signal,
    maxDevices = tobiiProInteger(input.maxDevices ?? 64, 1, 256),
    timeoutMs = tobiiProInteger(input.timeoutMs ?? 10000, 1, 120000),
    closeTimeoutMs = tobiiProInteger(input.closeTimeoutMs ?? 2000, 1, 30000);
  if (
    signal !== undefined &&
    (!signal ||
      typeof signal.aborted !== "boolean" ||
      typeof signal.addEventListener !== "function" ||
      typeof signal.removeEventListener !== "function")
  )
    throw new TobiiProError("input");
  if (signal?.aborted) throw new TobiiProError("aborted");
  const pipe = openWireProcess({
    executable: input.pythonExecutable,
    args: [
      "-u",
      "-B",
      input.bridgePath ??
        fileURLToPath(new URL("./bridge.py", import.meta.url)),
    ],
    signal,
    timeoutMs,
    closeTimeoutMs,
    maxBytes: 8388608,
    Error: TobiiProError,
  });
  let result, close;
  try {
    result = validateTobiiProDiscovery(
      await pipe.request("discover", { maxDevices, leaseMs: 30000 }),
      maxDevices,
    );
  } finally {
    close = await pipe.close();
  }
  if (signal?.aborted) throw new TobiiProError("aborted");
  if (
    close.forced ||
    !close.processExited ||
    close.subscriptionsStopped !== true ||
    close.calibrationLeft !== true
  )
    throw new TobiiProError("backend");
  return Object.freeze({
    ...result,
    complete: true,
    close: Object.freeze({
      forced: false,
      processExited: true,
      subscriptionsStopped: true,
      calibrationLeft: true,
    }),
  });
}
