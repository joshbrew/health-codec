import { boundedInteger, FhirError, jsonObject } from "../fhir/http.js";
import {
  fhirResourceTypes,
  type FhirResourceMap,
  type FhirResourceType,
} from "../fhir/r4.js";

export interface FhirNdjsonOptions {
  /** Expected file resource type. Every row is checked; contained resources remain unmodified. */
  readonly resourceType?: FhirResourceType;
  /** Default 1 MiB per record, excluding LF/CRLF; range 16 bytes–16 MiB. */
  readonly maxLineBytes?: number;
  /** Default 256 MiB total received bytes; range 16 bytes–1 TiB. */
  readonly maxBytes?: number;
  /** Default 1 million records; range 1–100 million. No array of all records is retained. */
  readonly maxRecords?: number;
  /** Default 1 MiB per input chunk; range 1 byte–16 MiB. */
  readonly maxChunkBytes?: number;
  /** Default true. Set false only for an interface that permits a final JSON record without its newline. */
  readonly requireFinalNewline?: boolean;
}
export interface FhirNdjsonRow<K extends FhirResourceType = FhirResourceType> {
  readonly data: FhirResourceMap[K];
  /** Same complete parsed object as data, including native extensions/unknown fields. */
  readonly raw: FhirResourceMap[K];
  /** Exact JSON text without its line ending. JSON numeric precision is native JS; use this text for original decimal lexemes. */
  readonly rawText: string;
  /** Owned original bytes including the original LF/CRLF (or absent final terminator when explicitly allowed). */
  readonly rawBytes: Uint8Array;
  readonly lineEnding: "\n" | "\r\n" | "";
  readonly lineNumber: number;
}
const names = new Set<string>(fhirResourceTypes);
/** Bound structure as well as bytes. This is envelope validation, not FHIR profile/terminology validation. */
export function bulkJson(text: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new FhirError("protocol");
  }
  let nodes = 0;
  const visit = (v: unknown, depth: number) => {
    if (++nodes > 100000 || depth > 64) throw new FhirError("capacity");
    if (v && typeof v === "object")
      for (const key of Object.keys(v))
        visit((v as Record<string, unknown>)[key], depth + 1);
  };
  visit(value, 0);
  return jsonObject(value);
}
/** Demand-driven UTF-8 NDJSON reader. Holds one input chunk and a bounded partial record, yields one owned record at a time, and closes its source on break/error. Blank lines/BOM/invalid UTF-8 are rejected. */
export async function* readFhirNdjson<
  K extends FhirResourceType = FhirResourceType,
>(
  source: AsyncIterable<Uint8Array>,
  options: FhirNdjsonOptions & { readonly resourceType?: K } = {},
): AsyncGenerator<FhirNdjsonRow<K>, void, unknown> {
  const lineMax = boundedInteger(options.maxLineBytes ?? 1048576, 16, 16777216),
    totalMax = boundedInteger(options.maxBytes ?? 268435456, 16, 1099511627776),
    recordMax = boundedInteger(options.maxRecords ?? 1000000, 1, 100000000),
    chunkMax = boundedInteger(options.maxChunkBytes ?? 1048576, 1, 16777216);
  if (
    (options.resourceType !== undefined && !names.has(options.resourceType)) ||
    (options.requireFinalNewline !== undefined &&
      typeof options.requireFinalNewline !== "boolean") ||
    !source ||
    typeof source[Symbol.asyncIterator] !== "function"
  )
    throw new FhirError("input");
  let buffer = new Uint8Array(Math.min(4096, lineMax + 1)),
    length = 0,
    total = 0,
    records = 0,
    emptyChunks = 0;
  const append = (part: Uint8Array) => {
    if (length + part.length > lineMax + 1) throw new FhirError("capacity");
    if (length + part.length > buffer.length) {
      const next = new Uint8Array(
        Math.min(
          lineMax + 1,
          Math.max(length + part.length, buffer.length * 2),
        ),
      );
      next.set(buffer.subarray(0, length));
      buffer = next;
    }
    buffer.set(part, length);
    length += part.length;
  };
  const row = (newline: boolean): FhirNdjsonRow<K> => {
    const cr = newline && length > 0 && buffer[length - 1] === 13,
      size = length - (cr ? 1 : 0);
    if (size > lineMax) throw new FhirError("capacity");
    if (!size) throw new FhirError("protocol");
    if (buffer.subarray(0, size).includes(13)) throw new FhirError("protocol");
    if (++records > recordMax) throw new FhirError("capacity");
    const rawBytes = new Uint8Array(length + (newline ? 1 : 0));
    rawBytes.set(buffer.subarray(0, length));
    if (newline) rawBytes[length] = 10;
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        rawBytes.subarray(0, size),
      );
    } catch {
      throw new FhirError("protocol");
    }
    if (text.charCodeAt(0) === 0xfeff) throw new FhirError("protocol");
    const data = bulkJson(text);
    if (
      typeof data.resourceType !== "string" ||
      !names.has(data.resourceType) ||
      (options.resourceType !== undefined &&
        data.resourceType !== options.resourceType)
    )
      throw new FhirError("protocol");
    length = 0;
    return Object.freeze({
      data: data as unknown as FhirResourceMap[K],
      raw: data as unknown as FhirResourceMap[K],
      rawText: text,
      rawBytes,
      lineEnding: newline ? (cr ? "\r\n" : "\n") : "",
      lineNumber: records,
    });
  };
  for await (const chunk of source) {
    if (
      !(chunk instanceof Uint8Array) ||
      !(chunk.buffer instanceof ArrayBuffer)
    )
      throw new FhirError("input");
    if (!chunk.length) {
      if (++emptyChunks > 1024) throw new FhirError("capacity");
      continue;
    }
    emptyChunks = 0;
    if (chunk.length > chunkMax || total + chunk.length > totalMax)
      throw new FhirError("capacity");
    total += chunk.length;
    let start = 0;
    for (let i = 0; i < chunk.length; i++)
      if (chunk[i] === 10) {
        append(chunk.subarray(start, i));
        yield row(true);
        start = i + 1;
      }
    append(chunk.subarray(start));
  }
  if (length) {
    if (options.requireFinalNewline !== false) throw new FhirError("protocol");
    yield row(false);
  }
}
