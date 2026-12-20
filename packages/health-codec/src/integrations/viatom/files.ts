import {
  ViatomError,
  type ViatomFamily,
  type ViatomFileEntry,
} from "./types.js";
import { viatomBytes } from "./codec.js";
/** Native names only. No separators/control bytes,lossy encoding,extension insertion or truncation. */
export function encodeViatomFileName(
  family: ViatomFamily,
  name: string,
): Uint8Array {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (
    !limit ||
    typeof name !== "string" ||
    name.length < 1 ||
    name.length > limit ||
    !/^[A-Za-z0-9_.-]+$/.test(name) ||
    name === "." ||
    name === ".."
  )
    throw new ViatomError("input");
  const bytes = new TextEncoder().encode(name),
    out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}
/** Strict selected file-list dialects;raw response remains separately available. */
export function decodeViatomFileList(
  family: ViatomFamily,
  input: Uint8Array | string,
): readonly ViatomFileEntry[] {
  if (family === "oxy") {
    if (typeof input !== "string" || input.length > 8192)
      throw new ViatomError("format");
    let text = input.trim();
    if (text.startsWith("[")) {
      if (!text.endsWith("]")) throw new ViatomError("format");
      text = text.slice(1, -1).trim();
    } else if (text.endsWith("]")) throw new ViatomError("format");
    if (!text) return [];
    const names = text.split(",");
    if (names.length > 255) throw new ViatomError("capacity");
    return names.map((n, index) => {
      const name = n.trim();
      try {
        encodeViatomFileName("oxy", name);
      } catch {
        throw new ViatomError("format");
      }
      return { name, index, size: null };
    });
  }
  if (family !== "oxy2" || typeof input === "string")
    throw new ViatomError("input");
  const bytes = viatomBytes(input, 1, 4081),
    count = bytes[0];
  if (bytes.length !== 1 + 16 * count) throw new ViatomError("format");
  return Array.from({ length: count }, (_, index) => {
    const rawName = bytes.slice(1 + 16 * index, 17 + 16 * index),
      zero = rawName.indexOf(0),
      end = zero < 0 ? 16 : zero;
    if (rawName.subarray(end).some((b) => b !== 0))
      throw new ViatomError("format");
    const chars = rawName.subarray(0, end);
    if (chars.some((b) => b > 127)) throw new ViatomError("format");
    const name = new TextDecoder().decode(chars);
    try {
      encodeViatomFileName("oxy2", name);
    } catch {
      throw new ViatomError("format");
    }
    return { name, index, size: null, rawName };
  });
}
