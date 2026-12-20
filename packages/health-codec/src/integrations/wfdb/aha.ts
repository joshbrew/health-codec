import { binaryFile } from "../../files/binary.js";
import type { BinaryFileSource } from "../../files/binary.js";
import { limit } from "./header.js";
import { WfdbError } from "./types.js";
import type {
  WfdbAhaAnnotation,
  WfdbAhaFormat,
  WfdbAnnotationEnd,
  WfdbAnnotationOptions,
} from "./types.js";
const mappings: Readonly<Record<string, number>> = Object.freeze({
  E: 10,
  F: 6,
  N: 1,
  O: 22,
  P: 12,
  Q: 13,
  R: 41,
  U: 14,
  V: 5,
  "[": 32,
  "]": 33,
});
/** Explicit16-byte AHA decoding. Distribution milliseconds and WFDB sample intervals remain distinct;no format guessing or clock conversion. The original WFDB mapping is informational;all bytes remain available. */
export async function* readWfdbAhaAnnotations(
  input: Uint8Array | Blob | BinaryFileSource,
  options: WfdbAnnotationOptions & { readonly format: WfdbAhaFormat },
): AsyncGenerator<WfdbAhaAnnotation | WfdbAnnotationEnd> {
  if (!options || !["aha-distribution", "aha-wfdb"].includes(options.format))
    throw new WfdbError("input");
  const maxFile = limit(options.maxFileBytes, 34359738368, 1099511627776),
    maxCount = limit(options.maxAnnotations, 10000000, 100000000),
    maxRecord = limit(options.maxAnnotationBytes, 65536, 1048576);
  let src: BinaryFileSource;
  try {
    src =
      input instanceof Uint8Array ||
      (typeof Blob !== "undefined" && input instanceof Blob)
        ? binaryFile(input)
        : (input as BinaryFileSource);
  } catch {
    throw new WfdbError("input");
  }
  if (
    !src ||
    typeof src.read !== "function" ||
    !Number.isSafeInteger(src.size) ||
    src.size < 0
  )
    throw new WfdbError("input");
  if (src.size > maxFile || maxRecord < 16) throw new WfdbError("bounds");
  let pos = 0,
    begin = 0,
    buffer: Uint8Array = new Uint8Array(),
    count = 0;
  const check = () => {
    if (options.signal?.aborted) throw new WfdbError("aborted");
  };
  async function bytes(n: number) {
    check();
    if (pos + n > src.size) throw new WfdbError("truncated");
    const out = new Uint8Array(n);
    let done = 0;
    while (done < n) {
      if (pos < begin || pos >= begin + buffer.length) {
        begin = pos;
        const length = Math.min(32768, src.size - pos);
        try {
          buffer = await src.read(pos, length, options.signal);
        } catch (e) {
          throw e instanceof WfdbError ? e : new WfdbError("io");
        }
        check();
        if (
          !(buffer instanceof Uint8Array) ||
          buffer.length !== length ||
          (typeof SharedArrayBuffer !== "undefined" &&
            buffer.buffer instanceof SharedArrayBuffer)
        )
          throw new WfdbError("io");
      }
      const k = Math.min(n - done, buffer.length - (pos - begin));
      out.set(buffer.subarray(pos - begin, pos - begin + k), done);
      pos += k;
      done += k;
    }
    return out;
  }
  while (true) {
    const offset = pos,
      first = await bytes(1);
    if (first[0] === 255) {
      const trailing = src.size - pos;
      while (pos < src.size) {
        const b = await bytes(Math.min(32768, src.size - pos));
        if (b.some((v) => v !== 255)) throw new WfdbError("format");
      }
      yield Object.freeze({
        kind: "end",
        complete: true,
        offset,
        raw: first,
        trailingPaddingBytes: trailing,
      });
      return;
    }
    if (++count > maxCount) throw new WfdbError("bounds");
    const raw = new Uint8Array(16);
    raw[0] = first[0];
    raw.set(await bytes(15), 1);
    const v = new DataView(raw.buffer),
      code = raw[1],
      symbol = String.fromCharCode(code),
      time = BigInt((v.getUint16(2, true) << 16) | v.getUint16(4, true));
    const common = {
      kind: "aha-annotation" as const,
      code,
      symbol,
      mappedWfdbCode: mappings[symbol] ?? null,
      serial: v.getUint16(6, true),
      unused: raw[0],
      offset,
      raw,
    };
    if (options.format === "aha-distribution")
      yield Object.freeze({
        ...common,
        format: "aha-distribution",
        time,
        timeUnit: "milliseconds",
        reserved: raw.slice(8),
      });
    else
      yield Object.freeze({
        ...common,
        format: "aha-wfdb",
        time,
        timeUnit: "sample-intervals",
        subtype: v.getInt8(8),
        nativeWfdbCode: raw[9],
        auxiliary: raw.slice(10, 16),
      });
  }
}
