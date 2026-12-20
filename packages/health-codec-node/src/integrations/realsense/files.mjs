import { isAbsolute, resolve } from "node:path";
import { lstatSync, realpathSync } from "node:fs";
import { createRecordingFile } from "../../transports/files/recording-file.mjs";
import {
  RealSenseError,
  realSenseObject,
  realSenseInteger,
} from "health-codec/local/realsense";

export function absolutePath(v) {
  return (
    typeof v === "string" &&
    v.length > 0 &&
    v.length <= 4096 &&
    isAbsolute(v) &&
    !/[\x00-\x1f\x7f]/.test(v)
  );
}
export function playbackOptions(value) {
  const o = realSenseObject(value);
  if (
    Object.keys(o).some((k) => !["path", "realTime", "startUs"].includes(k)) ||
    !absolutePath(o.path) ||
    (o.realTime !== undefined && typeof o.realTime !== "boolean")
  )
    throw new RealSenseError("input");
  return Object.freeze({
    path: resolve(o.path),
    realTime: o.realTime ?? false,
    startUs: realSenseInteger(o.startUs ?? 0),
  });
}
export function recordingOptions(value) {
  const o = realSenseObject(value);
  if (
    Object.keys(o).some(
      (k) =>
        ![
          "directory",
          "fileName",
          "container",
          "compression",
          "maxBytes",
        ].includes(k),
    ) ||
    !absolutePath(o.directory) ||
    !["ros1-bag", "ros2-db3"].includes(o.container) ||
    typeof o.fileName !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}\.(bag|db3)$/.test(o.fileName) ||
    !o.fileName.endsWith(o.container === "ros1-bag" ? ".bag" : ".db3") ||
    /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])\./i.test(o.fileName) ||
    (o.compression !== undefined && typeof o.compression !== "boolean")
  )
    throw new RealSenseError("input");
  return Object.freeze({
    directory: resolve(o.directory),
    fileName: o.fileName,
    container: o.container,
    compression: o.compression ?? false,
    maxBytes: realSenseInteger(o.maxBytes ?? 68719476736, 1, 1099511627776),
  });
}
/** Host-pinned format policy;publication uses the shared owned recording-file boundary. */
export function recordingStore(o) {
  return createRecordingFile(o, RealSenseError);
}

export function playbackFile(o) {
  try {
    const path = realpathSync(o.path);
    if (!lstatSync(path).isFile()) throw new Error();
    return Object.freeze({ ...o, path });
  } catch {
    throw new RealSenseError("input");
  }
}
