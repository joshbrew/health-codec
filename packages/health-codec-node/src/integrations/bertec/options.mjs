import { createSource } from "health-codec";
import {
  BertecError,
  bertecInteger,
  bertecProfile,
} from "health-codec/local/bertec";
import {
  nativeObject,
  nativePath,
  nativeList,
} from "../../transports/process/native-validation.mjs";
const text = (v, max) =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= max &&
  !/[\x00-\x1f]/.test(v);
/** Inert,data-only host snapshot. Device setup cannot change these choices. */
export function snapshotBertecOptions(input) {
  const o = nativeObject(
    input,
    [
      "profile",
      "source",
      "serialNumbers",
      "pythonExecutable",
      "libraryPath",
      "bridgePath",
      "autoZero",
      "batchFrames",
      "capacityFrames",
      "timeoutMs",
      "discoveryTimeoutMs",
      "closeTimeoutMs",
      "leaseMs",
      "signal",
      "streamControl",
      "averaging",
      "lowpassFiltering",
    ],
    BertecError,
    true,
  );
  if (
    Object.values(o).some((v) => v === null) ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new BertecError("input");
  const serials = nativeList(o.serialNumbers, 1, 32, BertecError);
  if (
    o.profile !== bertecProfile ||
    new Set(serials).size !== serials.length ||
    serials.some((s) => !text(s, 31))
  )
    throw new BertecError("input");
  const source = createSource(
    nativeObject(
      o.source,
      ["targetUserId", "connectionId", "deviceId", "transport"],
      BertecError,
    ),
  );
  const c =
    o.streamControl === undefined
      ? {}
      : nativeObject(
          o.streamControl,
          ["syncPinMode", "auxPinMode"],
          BertecError,
          true,
        );
  const sync = c.syncPinMode === undefined ? 0 : c.syncPinMode,
    aux = c.auxPinMode === undefined ? 0 : c.auxPinMode;
  if (
    ![0, 1, 3, 5, 6, 32, 33, 34, 35].includes(sync) ||
    ![0, 32, 33, 34, 35].includes(aux) ||
    (sync === 1 && aux !== 0) ||
    (sync === 5 && aux === 0)
  )
    throw new BertecError("input");
  const result = {
    ...o,
    source,
    serialNumbers: Object.freeze(serials),
    pythonExecutable: nativePath(o.pythonExecutable, BertecError),
    libraryPath: nativePath(o.libraryPath, BertecError),
    ...(o.bridgePath === undefined
      ? {}
      : { bridgePath: nativePath(o.bridgePath, BertecError) }),
    streamControl: Object.freeze({ syncPinMode: sync, auxPinMode: aux }),
    autoZero: o.autoZero ?? false,
    batchFrames: bertecInteger(o.batchFrames ?? 64, 1, 256),
    capacityFrames: bertecInteger(o.capacityFrames ?? 1024, 128, 8192),
    timeoutMs: bertecInteger(o.timeoutMs ?? 90000, 100, 125000),
    discoveryTimeoutMs: bertecInteger(o.discoveryTimeoutMs ?? 75000, 1, 120000),
    closeTimeoutMs: bertecInteger(o.closeTimeoutMs ?? 2000, 1, 30000),
    leaseMs: bertecInteger(o.leaseMs ?? 10000, 1000, 60000),
  };
  for (const key of ["averaging", "lowpassFiltering"])
    if (o[key] !== undefined) result[key] = bertecInteger(o[key], 1, 4096);
  // External clocking disables the SDK filters. Reject an explicitly conflicting
  // policy rather than silently changing the requested signal semantics.
  if (
    [3, 5, 6].includes(sync) &&
    [result.averaging, result.lowpassFiltering].some((n) => n > 1)
  )
    throw new BertecError("input");
  if (
    typeof result.autoZero !== "boolean" ||
    result.discoveryTimeoutMs >= result.timeoutMs ||
    result.batchFrames > result.capacityFrames
  )
    throw new BertecError("input");
  return Object.freeze(result);
}
