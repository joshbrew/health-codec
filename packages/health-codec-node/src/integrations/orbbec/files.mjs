import { isAbsolute, resolve } from "node:path";
import { realpathSync, lstatSync } from "node:fs";
import { isIP } from "node:net";
import {
  OrbbecError,
  orbbecObject,
  orbbecInteger,
} from "health-codec/local/orbbec";
import { createRecordingFile } from "../../transports/files/recording-file.mjs";
const path = (v) =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= 4096 &&
  isAbsolute(v) &&
  !/[\x00-\x1f\x7f]/.test(v);
export function networkOptions(value) {
  const o = orbbecObject(value, ["address", "port"]);
  if (typeof o.address !== "string" || isIP(o.address) !== 4)
    throw new OrbbecError("input");
  return Object.freeze({
    address: o.address,
    port: orbbecInteger(o.port, 1, 65535),
  });
}
export function playbackOptions(value) {
  const o = orbbecObject(value);
  if (
    Object.keys(o).some((k) => !["path", "rate", "startMs"].includes(k)) ||
    !path(o.path)
  )
    throw new OrbbecError("input");
  const rate = o.rate ?? 1;
  if (
    typeof rate !== "number" ||
    !Number.isFinite(rate) ||
    rate < 0.01 ||
    rate > 16
  )
    throw new OrbbecError("input");
  return Object.freeze({
    path: resolve(o.path),
    rate,
    startMs: orbbecInteger(o.startMs ?? 0, 0, 9223372036854),
  });
}
export function playbackFile(o) {
  try {
    const path = realpathSync(o.path);
    if (!lstatSync(path).isFile()) throw new Error();
    return Object.freeze({ ...o, path });
  } catch {
    throw new OrbbecError("input");
  }
}
export function recordingOptions(value) {
  const o = orbbecObject(value);
  if (
    Object.keys(o).some(
      (k) => !["directory", "fileName", "compression", "maxBytes"].includes(k),
    ) ||
    !path(o.directory) ||
    typeof o.fileName !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}\.bag$/.test(o.fileName) ||
    /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])\./i.test(o.fileName) ||
    (o.compression !== undefined && typeof o.compression !== "boolean")
  )
    throw new OrbbecError("input");
  return Object.freeze({
    directory: resolve(o.directory),
    fileName: o.fileName,
    compression: o.compression ?? false,
    maxBytes: orbbecInteger(o.maxBytes ?? 68719476736, 1, 1099511627776),
  });
}
export const recordingStore = (o) =>
  createRecordingFile({ ...o, container: "ros1-bag" }, OrbbecError);
