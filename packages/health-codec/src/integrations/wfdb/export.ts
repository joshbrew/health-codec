import type { BinaryFileSource } from "../../files/binary.js";
import { limit } from "./header.js";
import { readWfdbAnnotations } from "./annotations.js";
import { readWfdbAhaAnnotations } from "./aha.js";
import { WfdbError } from "./types.js";
import type {
  WfdbAnnotationWrite,
  WfdbAhaAnnotationWrite,
  WfdbAhaFormat,
  WfdbAnnotationFormat,
  WfdbAnnotationExportOptions,
  WfdbAnnotationSource,
} from "./types.js";

function settings(o: WfdbAnnotationExportOptions) {
  if (!o || typeof o !== "object" || Array.isArray(o))
    throw new WfdbError("input");
  return {
    maxFile: limit(o.maxFileBytes, 34359738368, 1099511627776),
    maxCount: limit(o.maxAnnotations, 10000000, 100000000),
    maxRecord: limit(o.maxAnnotationBytes, 65536, 1048576),
    chunk: limit(o.chunkBytes, 65536, 1048576, 16),
    check() {
      if (o.signal?.aborted) throw new WfdbError("aborted");
    },
  };
}
function scalar(n: unknown, min: number, max: number): number {
  if (typeof n !== "number" || !Number.isInteger(n))
    throw new WfdbError("input");
  if (n < min || n > max) throw new WfdbError("bounds");
  return n;
}
function nativeBytes(b: unknown): asserts b is Uint8Array {
  if (
    !(b instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      b.buffer instanceof SharedArrayBuffer)
  )
    throw new WfdbError("input");
}
function iterable(v: unknown) {
  if (
    !v ||
    (typeof (v as AsyncIterable<unknown>)[Symbol.asyncIterator] !==
      "function" &&
      typeof (v as Iterable<unknown>)[Symbol.iterator] !== "function")
  )
    throw new WfdbError("input");
}
function pdp(v: DataView, at: number, n: number) {
  v.setUint16(at, n >>> 16, true);
  v.setUint16(at + 2, n & 65535, true);
}
/** Every output chunk is owned and never reused. Batching does not prefetch the next source item after a full chunk is yielded. */
async function* chunks(
  input: AsyncIterable<Uint8Array>,
  o: WfdbAnnotationExportOptions,
): AsyncGenerator<Uint8Array> {
  const l = settings(o);
  let buffer = new Uint8Array(l.chunk),
    used = 0,
    total = 0;
  try {
    for await (const bytes of input) {
      l.check();
      if (total + bytes.length > l.maxFile) throw new WfdbError("bounds");
      total += bytes.length;
      let at = 0;
      while (at < bytes.length) {
        l.check();
        const n = Math.min(bytes.length - at, buffer.length - used);
        buffer.set(bytes.subarray(at, at + n), used);
        at += n;
        used += n;
        if (used === buffer.length) {
          yield buffer;
          l.check();
          buffer = new Uint8Array(l.chunk);
          used = 0;
        }
      }
    }
    l.check();
    if (used) yield buffer.slice(0, used);
  } catch (e) {
    throw e instanceof WfdbError ? e : new WfdbError("io");
  }
}

/** Canonical compact WFDB bytes from structured native annotations. Preserves event order,times,fields and AUX bytes;raw modifier spelling is intentionally regenerated. No sorting,rate conversion,metadata insertion or code remapping. An EOF is emitted only on successful source exhaustion. */
export async function* encodeWfdbAnnotations(
  input: WfdbAnnotationSource<WfdbAnnotationWrite>,
  options: WfdbAnnotationExportOptions = {},
): AsyncGenerator<Uint8Array> {
  const l = settings(options);
  iterable(input);
  async function* records() {
    let previous = 0n,
      channel = 0,
      num = 0,
      count = 0;
    const maxSkip = 2147483647n;
    for await (const a of input) {
      l.check();
      if (++count > l.maxCount) throw new WfdbError("bounds");
      if (!a || typeof a !== "object" || typeof a.sample !== "bigint")
        throw new WfdbError("input");
      const sample = a.sample,
        code = scalar(a.code, 0, 58),
        sub = scalar(a.subtype ?? 0, -128, 127),
        ch = scalar(a.channel ?? 0, 0, 255),
        number = scalar(a.num ?? 0, -128, 127);
      const delta = sample - previous;
      // Code0 with a zero interval would be EOF. Reserve a final +1 interval instead.
      const direct = code !== 0 && delta >= 0n && delta <= 1023n;
      let remainder = direct ? 0n : delta - (code === 0 ? 1n : 0n);
      const skipCount =
        (remainder < 0n ? -remainder : remainder) + maxSkip - 1n;
      const skips = skipCount / maxSkip;
      let size =
        2 + (sub ? 2 : 0) + (ch !== channel ? 2 : 0) + (number !== num ? 2 : 0);
      if (skips * 6n + BigInt(size) > BigInt(l.maxRecord))
        throw new WfdbError("bounds");
      size += Number(skips) * 6;
      const aux = a.auxiliary ?? [];
      if (!Array.isArray(aux)) throw new WfdbError("input");
      for (const field of aux) {
        if (!field || typeof field !== "object") throw new WfdbError("input");
        nativeBytes(field.bytes);
        if (field.bytes.length > 255) throw new WfdbError("bounds");
        if (field.padding !== undefined) {
          scalar(field.padding, 0, 255);
          if (!(field.bytes.length % 2)) throw new WfdbError("input");
        }
        size += 2 + field.bytes.length + (field.bytes.length % 2);
        if (size > l.maxRecord) throw new WfdbError("bounds");
      }
      const raw = new Uint8Array(size),
        v = new DataView(raw.buffer);
      let at = 0;
      const word = (code: number, value: number) => {
        v.setUint16(at, (code << 10) | value, true);
        at += 2;
      };
      while (remainder !== 0n) {
        const step =
          remainder > maxSkip
            ? maxSkip
            : remainder < -maxSkip
              ? -maxSkip
              : remainder;
        word(59, 0);
        pdp(v, at, Number(step));
        at += 4;
        remainder -= step;
      }
      word(code, direct ? Number(delta) : code === 0 ? 1 : 0);
      if (sub) word(61, sub & 255);
      if (ch !== channel) word(62, ch);
      if (number !== num) word(60, number & 255);
      for (const field of aux) {
        word(63, field.bytes.length);
        raw.set(field.bytes, at);
        at += field.bytes.length;
        if (field.bytes.length % 2) raw[at++] = field.padding ?? 0;
      }
      previous = sample;
      channel = ch;
      num = number;
      yield raw;
    }
    l.check();
    yield Uint8Array.of(0, 0);
  }
  yield* chunks(records(), options);
}

/** Canonical16-byte AHA output. Explicit clocks,code bytes and reserved fields;no lossy compact-to-AHA conversion. EOF pads to the next1024-byte boundary,including a full block when already aligned,matching the original WFDB writer. */
export async function* encodeWfdbAhaAnnotations(
  input: WfdbAnnotationSource<WfdbAhaAnnotationWrite>,
  options: WfdbAnnotationExportOptions & { readonly format: WfdbAhaFormat },
): AsyncGenerator<Uint8Array> {
  const l = settings(options);
  iterable(input);
  if (!["aha-distribution", "aha-wfdb"].includes(options.format))
    throw new WfdbError("input");
  async function* records() {
    let count = 0;
    for await (const a of input) {
      l.check();
      if (++count > l.maxCount || l.maxRecord < 16)
        throw new WfdbError("bounds");
      if (
        !a ||
        typeof a !== "object" ||
        a.format !== options.format ||
        typeof a.time !== "bigint"
      )
        throw new WfdbError("input");
      if (a.time < -2147483648n || a.time > 2147483647n)
        throw new WfdbError("bounds");
      const raw = new Uint8Array(16),
        v = new DataView(raw.buffer);
      raw[0] = scalar(a.unused ?? 0, 0, 254);
      raw[1] = scalar(a.code, 0, 255);
      pdp(v, 2, Number(a.time));
      v.setUint16(6, scalar(a.serial ?? count % 65536, 0, 65535), true);
      if (a.format === "aha-distribution") {
        if (a.timeUnit !== "milliseconds") throw new WfdbError("input");
        if (a.reserved !== undefined) {
          nativeBytes(a.reserved);
          if (a.reserved.length !== 8) throw new WfdbError("bounds");
          raw.set(a.reserved, 8);
        }
      } else {
        if (a.timeUnit !== "sample-intervals") throw new WfdbError("input");
        raw[8] = scalar(a.subtype ?? 0, -128, 127) & 255;
        raw[9] = scalar(a.nativeWfdbCode, 0, 255);
        if (a.auxiliary !== undefined) {
          nativeBytes(a.auxiliary);
          if (a.auxiliary.length > 6) throw new WfdbError("bounds");
          raw.set(a.auxiliary, 10);
        }
      }
      yield raw;
    }
    l.check();
    yield new Uint8Array(1024 - ((count * 16) % 1024)).fill(255);
  }
  yield* chunks(records(), options);
}

/** Byte-exact copy of a validated original annotation source,including unknown codes,modifier ordering,unused bits,AUX padding and EOF padding. Select the source's format explicitly. Never uses edited semantic fields. Completion requires the decoder's checked EOF. */
export async function* copyWfdbAnnotations(
  input: Uint8Array | Blob | BinaryFileSource,
  options: WfdbAnnotationExportOptions & {
    readonly format: WfdbAnnotationFormat;
  },
): AsyncGenerator<Uint8Array> {
  const l = settings(options);
  if (!["wfdb", "aha-distribution", "aha-wfdb"].includes(options.format))
    throw new WfdbError("input");
  async function* records() {
    const events =
      options.format === "wfdb"
        ? readWfdbAnnotations(input, options)
        : readWfdbAhaAnnotations(input, {
            ...options,
            format: options.format as WfdbAhaFormat,
          });
    for await (const event of events) {
      l.check();
      yield event.raw;
      if (event.kind === "end") {
        let left = event.trailingPaddingBytes;
        while (left) {
          l.check();
          const n = Math.min(left, l.chunk);
          yield new Uint8Array(n).fill(options.format === "wfdb" ? 0 : 255);
          left -= n;
        }
        return;
      }
    }
    throw new WfdbError("truncated");
  }
  yield* chunks(records(), options);
}
