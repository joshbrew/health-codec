import { HealthImportError } from "../../files/binary.js";
import type { PhilipsPrs1Header, PhilipsPrs1Chunk } from "./types.js";

/** Shared bounded outer record framing for native reports/events. No semantic defaults,unknown fixed-size guessing or second container parser. */
export interface NativePrs1Record {
  readonly index: number;
  readonly code: number;
  readonly headerPairIndex: number | null;
  readonly payloadOffset: number;
  readonly length: number;
  readonly raw: Uint8Array;
  readonly data: Uint8Array;
}
/** Fixed interval bytes have no code prefix. Null is absence,never a synthetic vendor code. */
export interface NativePrs1Interval extends Omit<
  NativePrs1Record,
  "code" | "headerPairIndex"
> {
  readonly code: null;
  readonly headerPairIndex: null;
}
export function* nativePrs1Intervals(
  chunk: PhilipsPrs1Chunk,
  recordBytes: number,
  maxRecords: number,
): Generator<NativePrs1Interval> {
  if (!Number.isSafeInteger(recordBytes) || recordBytes < 1)
    throw new HealthImportError("input");
  if (chunk.payload.length % recordBytes) throw new HealthImportError("format");
  if (chunk.payload.length / recordBytes > maxRecords)
    throw new HealthImportError("capacity");
  for (
    let offset = 0, index = 0;
    offset < chunk.payload.length;
    offset += recordBytes, index++
  ) {
    const data = chunk.payload.subarray(offset, offset + recordBytes);
    yield {
      index,
      code: null,
      headerPairIndex: null,
      payloadOffset: offset,
      length: recordBytes,
      raw: data,
      data,
    };
  }
}
export type Prs1RecordWidths = ReadonlyMap<
  number,
  { readonly length: number; readonly index: number | null }
>;
export function normalPrs1Pairs(h: PhilipsPrs1Header): Prs1RecordWidths {
  if (
    h.fileVersion !== 3 ||
    h.headerType !== 0 ||
    h.duplicateHeaderCodes.length
  )
    throw new HealthImportError("unsupported");
  return new Map(
    h.headerBlock.map((p, index) => [p.code, { length: p.size, index }]),
  );
}
export function* nativePrs1Records(
  chunk: PhilipsPrs1Chunk,
  widths: Prs1RecordWidths,
  minimums: ReadonlyMap<number, number>,
  maxRecords: number,
  unknown: "format" | "unsupported" = "format",
): Generator<NativePrs1Record> {
  let offset = 0,
    index = 0;
  while (offset < chunk.payload.length) {
    if (index >= maxRecords) throw new HealthImportError("capacity", offset);
    const code = chunk.payload[offset],
      pair = widths.get(code);
    if (!pair) throw new HealthImportError(unknown, offset);
    const begin = offset + 1,
      end = begin + pair.length;
    if (end > chunk.payload.length)
      throw new HealthImportError("truncated", offset);
    if (pair.length < (minimums.get(code) ?? 0))
      throw new HealthImportError("format", offset);
    yield {
      index,
      code,
      headerPairIndex: pair.index,
      payloadOffset: offset,
      length: pair.length,
      raw: chunk.payload.subarray(offset, end),
      data: chunk.payload.subarray(begin, end),
    };
    index++;
    offset = end;
  }
}
