import {
  validateKistlerDatOptions,
  KistlerError,
} from "health-codec/files/kistler";
import {
  nativeObject,
  nativePath,
  nativeInteger,
} from "../../transports/process/native-validation.mjs";
export function snapshotKistlerFile(input) {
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
      "maxRows",
      "timeoutMs",
      "closeTimeoutMs",
      "requestTimeoutMs",
    ],
    KistlerError,
    true,
  );
  const { path, requestTimeoutMs, ...parser } = o,
    options = validateKistlerDatOptions(parser),
    { signal, ...fixed } = options;
  return Object.freeze({
    path: nativePath(path, KistlerError),
    options: Object.freeze(fixed),
    signal,
    requestTimeoutMs: nativeInteger(
      requestTimeoutMs === undefined ? 30000 : requestTimeoutMs,
      1,
      300000,
      KistlerError,
    ),
    closeTimeoutMs: fixed.closeTimeoutMs,
  });
}
