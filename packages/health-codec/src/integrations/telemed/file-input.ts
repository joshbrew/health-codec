import {
  HealthImportError as E,
  type BinaryFileSource,
} from "../../files/binary.js";
/** Shared TELEMED owned range contract;zero-byte native frames do not touch the source. */
export async function telemedRange(
  source: BinaryFileSource,
  size: number,
  offset: number,
  count: number,
  signal: AbortSignal,
) {
  if (signal.aborted) throw new E("aborted");
  if (offset + count > size) throw new E("truncated", offset);
  if (!count) return new Uint8Array();
  const bytes = await source.read(offset, count, signal);
  if (signal.aborted) throw new E("aborted");
  if (
    !(bytes instanceof Uint8Array) ||
    !(bytes.buffer instanceof ArrayBuffer) ||
    bytes.length !== count
  )
    throw new E("truncated", offset);
  return bytes;
}
export const telemedLittleEndian =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
