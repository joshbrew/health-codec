import {
  MovesenseError,
  movesenseBytes,
  movesenseInteger,
} from "./protocol.js";

/** Native SBEM primitive values. Exact 64-bit integers remain bigint; NaN/Infinity remain visible. */
export type MovesenseLogValue = number | bigint | boolean | string;
/** Unedited descriptor text and ordered children. Paths are metadata, never evaluated or assigned as object keys. */
export interface MovesenseLogDescriptor {
  readonly id: number;
  readonly text: string;
  readonly path?: string;
  readonly format?: string;
  readonly modifier?: string;
  readonly nullValue?: string;
  readonly children?: readonly number[];
}
export interface MovesenseLogField {
  readonly descriptor: MovesenseLogDescriptor;
  /** Exact field position within this native payload, including zero-width array markers. */
  readonly offset: number;
  readonly byteLength: number;
  readonly kind: "value" | "array-begin" | "array-end";
  readonly rawValue?: MovesenseLogValue;
  /** Missing for array markers or unsupported conversion. Native null/nonfinite values are explicit. */
  readonly value?: MovesenseLogValue | null;
  readonly validity:
    "valid" | "native-null" | "nonfinite" | "unsupported-conversion" | "marker";
}
export interface MovesenseLogRaw {
  /** Offset in the uncompressed native stream, including the eight-byte file header. */
  readonly offset: number;
  readonly origin: "data" | "descriptors";
  readonly version: "SBEM0103" | "SBEM0112";
  /** Owned copies. Changing these cannot affect the reader or its descriptor table. */
  readonly header: Uint8Array;
  readonly payload: Uint8Array;
}
export type MovesenseLogEntry =
  | {
      readonly kind: "descriptor";
      readonly data: MovesenseLogDescriptor;
      readonly raw: MovesenseLogRaw;
    }
  | {
      readonly kind: "data";
      readonly data: {
        readonly id: number;
        readonly status:
          "decoded" | "unknown-descriptor" | "unsupported-format";
        /** Serialized order, including array markers and repeated IDs. No guessed sampling rates or UTC mapping. */
        readonly fields: readonly MovesenseLogField[];
      };
      readonly raw: MovesenseLogRaw;
    };
export interface MovesenseLogOptions {
  /** Exact matching firmware/log descriptor file, when descriptors are absent from the data. Includes its own SBEM header. */
  readonly descriptors?: Uint8Array;
  /** Combined input budget: default 16 MiB, maximum 256 MiB. */
  readonly maxInputBytes?: number;
  /** Per native chunk payload: default 1 MiB, maximum 16 MiB. */
  readonly maxChunkBytes?: number;
  /** Combined data/descriptor chunk budget: default 1,000,000, maximum 4,000,000. */
  readonly maxChunks?: number;
  /** Default 4096, maximum 65535 unique descriptor IDs. */
  readonly maxDescriptors?: number;
  /** Aggregate unique descriptor payload budget: default 2 MiB, maximum 16 MiB. */
  readonly maxDescriptorBytes?: number;
  /** Maximum expanded fields in one group: default 4096, maximum 65536; nesting depth is bounded at 32. */
  readonly maxFields?: number;
  readonly signal?: AbortSignal;
}
const utf8 = new TextDecoder("utf-8", { fatal: true });
function text(bytes: Uint8Array): string {
  try {
    return utf8.decode(bytes);
  } catch {
    throw new MovesenseError("format");
  }
}
function descriptor(
  bytes: Uint8Array,
  maxFields: number,
): MovesenseLogDescriptor {
  if (bytes.length < 3) throw new MovesenseError("format");
  const id = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  ).getUint16(0, true);
  if (!id || id === 65535) throw new MovesenseError("format");
  const original = text(bytes.subarray(2, bytes.at(-1) === 0 ? -1 : undefined));
  if (original.includes("\0")) throw new MovesenseError("format");
  const tags = new Map<string, string>();
  for (const line of original.split(/\r?\n/)) {
    const m = /^<(PTH|FRM|MOD|GRP)>(.*)$/.exec(line);
    if (!m || tags.has(m[1])) throw new MovesenseError("unsupported");
    tags.set(m[1], m[2].trim());
  }
  if (tags.has("GRP")) {
    if (tags.size !== 1 || !/^\d+(?:\s*,\s*\d+)*$/.test(tags.get("GRP")!))
      throw new MovesenseError("format");
    let count = 1;
    for (const char of tags.get("GRP")!)
      if (char === "," && ++count > maxFields)
        throw new MovesenseError("capacity");
    const children = tags.get("GRP")!.split(",").map(Number);
    if (children.some((n) => !Number.isInteger(n) || n < 1 || n >= 65535))
      throw new MovesenseError("format");
    return Object.freeze({
      id,
      text: original,
      children: Object.freeze(children),
    });
  }
  const path = tags.get("PTH");
  if (!path) throw new MovesenseError("format");
  if (path === "[" || path === "]") {
    if (tags.size !== 1) throw new MovesenseError("format");
    return Object.freeze({ id, text: original, path });
  }
  const frm = tags
    .get("FRM")
    ?.split(",")
    .map((s) => s.trim());
  if (
    !frm?.[0] ||
    frm.length > 2 ||
    (frm.length === 2 && !/^nillable=\S+$/.test(frm[1]))
  )
    throw new MovesenseError("format");
  return Object.freeze({
    id,
    text: original,
    path,
    format: frm[0],
    modifier: tags.get("MOD"),
    nullValue: frm[1]?.slice(9),
  });
}
const widths: Readonly<Record<string, number>> = Object.freeze({
  bool: 1,
  uint8: 1,
  int8: 1,
  uint16: 2,
  int16: 2,
  uint32: 4,
  int32: 4,
  uint64: 8,
  int64: 8,
  float32: 4,
  float64: 8,
});
function readValue(
  view: DataView,
  p: number,
  format: string,
): MovesenseLogValue {
  switch (format) {
    case "bool": {
      const n = view.getUint8(p);
      if (n > 1) throw new MovesenseError("format");
      return n === 1;
    }
    case "uint8":
      return view.getUint8(p);
    case "int8":
      return view.getInt8(p);
    case "uint16":
      return view.getUint16(p, true);
    case "int16":
      return view.getInt16(p, true);
    case "uint32":
      return view.getUint32(p, true);
    case "int32":
      return view.getInt32(p, true);
    case "uint64":
      return view.getBigUint64(p, true);
    case "int64":
      return view.getBigInt64(p, true);
    case "float32":
      return view.getFloat32(p, true);
    case "float64":
      return view.getFloat64(p, true);
    default:
      throw new MovesenseError("unsupported");
  }
}
function interpreted(
  rawValue: MovesenseLogValue,
  d: MovesenseLogDescriptor,
): Pick<MovesenseLogField, "value" | "validity"> {
  if (d.nullValue !== undefined) {
    let sentinel: MovesenseLogValue;
    try {
      if (typeof rawValue === "bigint") {
        if (!/^[+-]?\d+$/.test(d.nullValue)) throw new Error();
        sentinel = BigInt(d.nullValue);
      } else if (typeof rawValue === "number") {
        if (
          !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(
            d.nullValue,
          ) &&
          !/^[+-]?(?:nan|inf(?:inity)?)$/i.test(d.nullValue)
        )
          throw new Error();
        sentinel = /^[+-]?nan$/i.test(d.nullValue)
          ? NaN
          : /^[+-]?inf(?:inity)?$/i.test(d.nullValue)
            ? d.nullValue.startsWith("-")
              ? -Infinity
              : Infinity
            : Number(d.nullValue);
        if (d.format === "float32") sentinel = Math.fround(sentinel);
      } else throw new Error();
    } catch {
      return { validity: "unsupported-conversion" };
    }
    if (
      rawValue === sentinel ||
      (typeof rawValue === "number" &&
        Number.isNaN(rawValue) &&
        Number.isNaN(sentinel))
    )
      return { value: null, validity: "native-null" };
  }
  if (typeof rawValue === "number" && !Number.isFinite(rawValue))
    return { value: rawValue, validity: "nonfinite" };
  // Decode direction is the expression before the comma. The encoding direction is preserved, never executed.
  const expression = d.modifier?.split(",")[0].trim();
  if (!expression || expression === "x")
    return { value: rawValue, validity: "valid" };
  const m =
    /^x\s*([+*/-])\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)[fF]?$/.exec(
      expression,
    );
  if (
    !m ||
    typeof rawValue !== "number" ||
    !Number.isFinite(Number(m[2])) ||
    (m[1] === "/" && Number(m[2]) === 0)
  )
    return { validity: "unsupported-conversion" };
  const c = Number(m[2]),
    value =
      m[1] === "*"
        ? rawValue * c
        : m[1] === "/"
          ? rawValue / c
          : m[1] === "+"
            ? rawValue + c
            : rawValue - c;
  return { value, validity: Number.isFinite(value) ? "valid" : "nonfinite" };
}

/**
 * Demand-driven reader for uncompressed native SBEM0103/0112 logs, including separate descriptors.
 * Iterate one chunk at a time; no decoded recording or background task is retained. Input buffers are borrowed
 * until iteration ends: keep them unchanged. Each yielded raw payload/header is owned; metadata is frozen.
 * Unknown IDs/formats yield explicit raw-only data. Malformed/truncated payloads, conflicting descriptors,
 * cycles, size overruns and unknown descriptor grammar throw. Stopping early does not validate the unread tail.
 * Call in a worker for large logs. No BLE/MDS access, disk/network I/O, sensor writes or timestamp inference.
 */
export function* readMovesenseLog(
  bytes: Uint8Array,
  options: MovesenseLogOptions = {},
): Generator<MovesenseLogEntry, void, unknown> {
  const maxInput = movesenseInteger(
    options.maxInputBytes ?? 16 * 1024 ** 2,
    8,
    256 * 1024 ** 2,
  );
  const maxChunk = movesenseInteger(
    options.maxChunkBytes ?? 1024 ** 2,
    2,
    16 * 1024 ** 2,
  );
  const maxChunks = movesenseInteger(options.maxChunks ?? 1000000, 1, 4000000);
  const maxDescriptors = movesenseInteger(
    options.maxDescriptors ?? 4096,
    1,
    65535,
  );
  const maxDescriptorBytes = movesenseInteger(
    options.maxDescriptorBytes ?? 2 * 1024 ** 2,
    2,
    16 * 1024 ** 2,
  );
  const maxFields = movesenseInteger(options.maxFields ?? 4096, 1, 65536);
  movesenseBytes(bytes, 256 * 1024 ** 2);
  const descriptors = options.descriptors;
  if (descriptors !== undefined) movesenseBytes(descriptors, 256 * 1024 ** 2);
  if (bytes.length + (descriptors?.length ?? 0) > maxInput)
    throw new MovesenseError("capacity");
  const table = new Map<number, MovesenseLogDescriptor>();
  let chunks = 0,
    descriptorBytes = 0;
  // Bounded cache: at most maxFields compiled descriptor references across all used groups.
  const cache = new Map<number, readonly MovesenseLogDescriptor[]>();
  let cachedFields = 0;
  const abort = () => {
    if (options.signal?.aborted) throw new MovesenseError("aborted");
  };
  const flattened = (
    id: number,
  ): readonly MovesenseLogDescriptor[] | undefined => {
    const cached = cache.get(id);
    if (cached) return cached;
    const result: MovesenseLogDescriptor[] = [],
      visiting = new Set<number>();
    let nodes = 0;
    const walk = (n: number, depth: number): boolean => {
      abort();
      if (++nodes > maxFields * 4 || depth > 32 || result.length >= maxFields)
        throw new MovesenseError("capacity");
      if (visiting.has(n)) throw new MovesenseError("format");
      const d = table.get(n);
      if (!d) return false;
      if (d.children) {
        visiting.add(n);
        for (const child of d.children)
          if (!walk(child, depth + 1)) return false;
        visiting.delete(n);
      } else result.push(d);
      return true;
    };
    if (!walk(id, 0)) return undefined;
    if (cachedFields + result.length <= maxFields) {
      cache.set(id, result);
      cachedFields += result.length;
    }
    return result;
  };
  const sources: readonly (readonly [MovesenseLogRaw["origin"], Uint8Array])[] =
    descriptors
      ? [
          ["descriptors", descriptors],
          ["data", bytes],
        ]
      : [["data", bytes]];
  for (const [origin, input] of sources) {
    abort();
    const header = text(input.subarray(0, 8));
    if (header !== "SBEM0103" && header !== "SBEM0112")
      throw new MovesenseError("unsupported");
    const version = header,
      view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    let p = 8;
    const word = (size: 2 | 4) => {
      if (p >= input.length) throw new MovesenseError("format");
      const short = input[p++];
      if (short !== 255) return short;
      if (p + size > input.length) throw new MovesenseError("format");
      const n = size === 2 ? view.getUint16(p, true) : view.getUint32(p, true);
      p += size;
      return n;
    };
    while (p < input.length) {
      abort();
      if (++chunks > maxChunks) throw new MovesenseError("capacity");
      const offset = p,
        id = word(2),
        length = word(4),
        start = p;
      if (length > maxChunk) throw new MovesenseError("capacity");
      if (p + length > input.length || id === 65535)
        throw new MovesenseError("format");
      p += length;
      const raw: MovesenseLogRaw = {
        offset,
        origin,
        version,
        header: Uint8Array.from(input.subarray(offset, start)),
        payload: Uint8Array.from(input.subarray(start, p)),
      };
      if (id === 0) {
        const d = descriptor(raw.payload, maxFields),
          old = table.get(d.id);
        if (old && old.text !== d.text) throw new MovesenseError("integrity");
        if (!old) {
          descriptorBytes += length;
          if (
            table.size >= maxDescriptors ||
            descriptorBytes > maxDescriptorBytes
          )
            throw new MovesenseError("capacity");
          table.set(d.id, d);
          cache.clear();
          cachedFields = 0;
        }
        yield { kind: "descriptor", data: d, raw };
        continue;
      }
      if (origin === "descriptors") throw new MovesenseError("format");
      const flat = flattened(id);
      if (!flat) {
        yield {
          kind: "data",
          data: { id, status: "unknown-descriptor", fields: [] },
          raw,
        };
        continue;
      }
      if (
        flat.some(
          (d) =>
            d.path !== "[" &&
            d.path !== "]" &&
            d.format !== "utf8" &&
            !Object.hasOwn(widths, d.format ?? ""),
        )
      ) {
        yield {
          kind: "data",
          data: { id, status: "unsupported-format", fields: [] },
          raw,
        };
        continue;
      }
      const fields: MovesenseLogField[] = [];
      let cursor = start,
        arrays = 0;
      for (const d of flat) {
        abort();
        if (d.path === "[" || d.path === "]") {
          arrays += d.path === "[" ? 1 : -1;
          if (arrays < 0 || arrays > 32) throw new MovesenseError("format");
          fields.push({
            descriptor: d,
            kind: d.path === "[" ? "array-begin" : "array-end",
            offset: cursor - start,
            byteLength: 0,
            validity: "marker",
          });
          continue;
        }
        let rawValue: MovesenseLogValue, size: number;
        if (d.format === "utf8") {
          // Only a terminal UTF-8 leaf is unambiguous. No internal string-length framing is invented.
          if (d !== flat.at(-1)) throw new MovesenseError("unsupported");
          size = p - cursor;
          if (!size || input[p - 1] !== 0) throw new MovesenseError("format");
          rawValue = text(input.subarray(cursor, p - 1));
          if (rawValue.includes("\0")) throw new MovesenseError("format");
        } else {
          size = widths[d.format!];
          if (cursor + size > p) throw new MovesenseError("format");
          rawValue = readValue(view, cursor, d.format!);
        }
        fields.push({
          descriptor: d,
          kind: "value",
          offset: cursor - start,
          byteLength: size,
          rawValue,
          ...interpreted(rawValue, d),
        });
        cursor += size;
      }
      if (cursor !== p || arrays !== 0) throw new MovesenseError("format");
      yield { kind: "data", data: { id, status: "decoded", fields }, raw };
    }
  }
}
