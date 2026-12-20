import { validateAmtiBsfOptions, AmtiError } from "health-codec/files/amti";
import {
  nativeObject,
  nativePath,
  nativeInteger,
} from "../../transports/process/native-validation.mjs";
export function snapshotAmtiFile(input) {
  const o = nativeObject(
    input,
    [
      "path",
      "profile",
      "source",
      "signal",
      "batchRows",
      "maxFileBytes",
      "maxMemoryBytes",
      "maxBatchBytes",
      "maxInstruments",
      "maxRows",
      "timeoutMs",
      "closeTimeoutMs",
      "requestTimeoutMs",
    ],
    AmtiError,
    true,
  );
  const { path, requestTimeoutMs, ...parser } = o,
    options = validateAmtiBsfOptions(parser),
    { signal, ...fixed } = options;
  return Object.freeze({
    path: nativePath(path, AmtiError),
    options: Object.freeze(fixed),
    signal,
    requestTimeoutMs: nativeInteger(
      requestTimeoutMs === undefined ? 30000 : requestTimeoutMs,
      1,
      300000,
      AmtiError,
    ),
    closeTimeoutMs: fixed.closeTimeoutMs,
  });
}
