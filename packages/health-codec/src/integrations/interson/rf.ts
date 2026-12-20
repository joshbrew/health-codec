import {
  IntersonRfError as E,
  type IntersonRfOptions,
  type IntersonRfFormat,
  type IntersonRfFrame,
} from "./types.js";
const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
/** Decode one complete host-copied callback from the pinned Kitware SDK1/ArraySDK2 wrapper.
 * Explicit selection only,no native session or scanner control. Copy borrowed callback bytes before the producer
 * reuses them. On little-endian JS hosts the owned raw snapshot and signed samples share one allocation.
 * No PLUS uint8 RF truncation,source clock,physical geometry or variable native ABI is inferred. */
export function decodeIntersonRf<F extends IntersonRfFormat>(
  data: Uint8Array,
  input: IntersonRfOptions<F>,
): Extract<IntersonRfFrame, { format: F }> {
  if (
    !(data instanceof Uint8Array) ||
    !(data.buffer instanceof ArrayBuffer) ||
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const o: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k)!;
    if (
      typeof k !== "string" ||
      !["format", "maxRetainedBytes"].includes(k) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new E("input");
    o[k] = d.value;
  }
  const format = o.format;
  if (format !== "seemore-sdk1-rf" && format !== "simpli-array-sdk2-rf")
    throw new E("input");
  const lines = format === "seemore-sdk1-rf" ? 241 : 127,
    values = lines * 2048,
    bytes = values * 2,
    max = o.maxRetainedBytes === undefined ? 2 * 1024 ** 2 : o.maxRetainedBytes;
  if (
    typeof max !== "number" ||
    !Number.isSafeInteger(max) ||
    max < 0 ||
    max > 4 * 1024 ** 2
  )
    throw new E("input");
  if (data.byteLength !== bytes) throw new E("format");
  const retainedBytes = bytes * (littleEndian ? 1 : 2);
  if (retainedBytes > max) throw new E("capacity");
  const raw = new Uint8Array(data);
  let samples: Int16Array;
  if (littleEndian) samples = new Int16Array(raw.buffer);
  else {
    samples = new Int16Array(values);
    const view = new DataView(raw.buffer);
    for (let i = 0; i < values; i++) samples[i] = view.getInt16(i * 2, true);
  }
  return Object.freeze({
    format,
    kind: "rf",
    lines,
    samplesPerLine: 2048,
    shape: Object.freeze([lines, 2048]),
    order: "line-sample",
    unit: "native-digital-counts",
    samples,
    raw,
    retainedBytes,
  }) as Extract<IntersonRfFrame, { format: F }>;
}
