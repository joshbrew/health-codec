import {
  validateTekscanMovieOptions,
  TekscanError,
} from "health-codec/files/tekscan";
import {
  nativeObject,
  nativeInteger,
  nativePath,
} from "../../transports/process/native-validation.mjs";
/** Shared inert file snapshot; no stat/open/worker until explicitly started. */
export function snapshotTekscanFile(input) {
  const o = nativeObject(
    input,
    [
      "path",
      "source",
      "expected",
      "signal",
      "maxBytes",
      "maxLineBytes",
      "chunkBytes",
      "timeoutMs",
      "maxCells",
      "maxFrames",
      "maxHeaderBytes",
      "maxFrameBytes",
      "maxTokenCodeUnits",
      "requestTimeoutMs",
      "closeTimeoutMs",
    ],
    TekscanError,
  );
  const { path, requestTimeoutMs, closeTimeoutMs, ...parser } = o,
    options = validateTekscanMovieOptions(parser),
    { signal, ...fixed } = options;
  return Object.freeze({
    path: nativePath(path, TekscanError),
    options: fixed,
    signal,
    requestTimeoutMs: nativeInteger(
      requestTimeoutMs ?? 30000,
      1,
      300000,
      TekscanError,
    ),
    closeTimeoutMs: nativeInteger(
      closeTimeoutMs ?? 2000,
      1,
      30000,
      TekscanError,
    ),
  });
}
