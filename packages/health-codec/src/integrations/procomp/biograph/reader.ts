import {
  binaryFile,
  fileBytes,
  checkImportAbort,
  importInteger,
  HealthImportError as E,
  utf8,
  type BinaryFileSource,
} from "../../../files/binary.js";
import { readCsvStream, CsvImportError } from "../../../files/csv.js";
import type {
  BioGraphInput,
  BioGraphFile,
  BioGraphReadOptions,
  BioGraphRow,
} from "./types.js";

export function bioGraphSettings(input: BioGraphReadOptions) {
  if (
    !input ||
    !["channel", "interval"].includes(input.mode) ||
    (input.sampleRateHz !== undefined &&
      (!Number.isFinite(input.sampleRateHz) ||
        input.sampleRateHz <= 0 ||
        input.sampleRateHz > 10000000)) ||
    (input.toleranceSeconds !== undefined &&
      (input.sampleRateHz === undefined ||
        !Number.isFinite(input.toleranceSeconds) ||
        input.toleranceSeconds < 0)) ||
    (input.expectedHeader !== undefined &&
      (!Array.isArray(input.expectedHeader) ||
        input.expectedHeader.length !== 9 ||
        input.expectedHeader.some(
          (l) => typeof l !== "string" || /[\r\n\0]/.test(l),
        )))
  )
    throw new E("input");
  return Object.freeze({
    ...input,
    expectedHeader:
      input.expectedHeader === undefined
        ? undefined
        : Object.freeze([...input.expectedHeader]),
    maxFileBytes: importInteger(
      input.maxFileBytes ?? 256 * 1024 ** 2,
      1,
      8 * 1024 ** 3,
    ),
    maxHeaderBytes: importInteger(input.maxHeaderBytes ?? 65536, 9, 1048576),
    maxRows: importInteger(input.maxRows ?? 10000000, 1, 1000000000),
    chunkBytes: importInteger(input.chunkBytes ?? 32768, 1, 1048576),
    maxCellChars: importInteger(input.maxCellChars ?? 128, 1, 4096),
  });
}
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
/** Independent bounded reader for the selected header-bearing BioGraph export layout.
 * UTF-8 only (optional BOM), LF/CRLF, two finite decimal/scientific numeric cells.
 * No header-number scraping, sensor inference, sample synthesis or timestamp expansion.
 */
export async function openBioGraph(
  input: BioGraphInput,
  options: BioGraphReadOptions,
): Promise<BioGraphFile> {
  const o = bioGraphSettings(options);
  checkImportAbort(o.signal);
  if (
    !input ||
    !Number.isSafeInteger(
      input instanceof Uint8Array ? input.byteLength : input.size,
    )
  )
    throw new E("input");
  const size = input instanceof Uint8Array ? input.byteLength : input.size;
  if (size < 1) throw new E("truncated");
  if (
    size > o.maxFileBytes ||
    (input instanceof Uint8Array && size > 64 * 1024 ** 2)
  )
    throw new E("capacity");
  const source: BinaryFileSource =
    input instanceof Uint8Array ||
    (typeof Blob !== "undefined" && input instanceof Blob)
      ? binaryFile(input as Uint8Array | Blob)
      : (input as BinaryFileSource);
  if (typeof source.read !== "function") throw new E("input");
  const range = async (offset: number, length: number) => {
    importInteger(offset, 0, size);
    importInteger(length, 0, Math.min(o.chunkBytes, size - offset));
    try {
      return new Uint8Array(await fileBytes(source, offset, length, o.signal));
    } catch (error) {
      if (error instanceof E) throw error;
      throw new E("format", offset);
    }
  };
  const storage = new Uint8Array(Math.min(size, o.maxHeaderBytes));
  let offset = 0,
    lines = 0;
  while (lines < 9) {
    if (offset === storage.length)
      throw new E(offset === size ? "truncated" : "capacity", offset);
    const bytes = await range(
      offset,
      Math.min(o.chunkBytes, storage.length - offset),
    );
    let n = 0;
    for (; n < bytes.length; n++)
      if (bytes[n] === 10 && ++lines === 9) {
        n++;
        break;
      }
    storage.set(bytes.subarray(0, n), offset);
    offset += n;
  }
  const headerRaw = storage.slice(0, offset),
    text = utf8(headerRaw).replace(/^\uFEFF/, ""),
    headerLines = text
      .slice(0, -1)
      .split("\n")
      .map((s) => (s.endsWith("\r") ? s.slice(0, -1) : s));
  if (headerLines.length !== 9 || headerLines.some((s) => /[\r\0]/.test(s)))
    throw new E("format");
  const markers = ["Export Channel Data", "Interval Data Export"],
    expected = o.mode === "channel" ? 0 : 1;
  if (
    !text.includes(markers[expected]) ||
    text.includes(markers[1 - expected]) ||
    o.expectedHeader?.some((l, i) => l !== headerLines[i])
  )
    throw new E("format");
  const header = Object.freeze({
    layout: "biograph-nine-line-two-column" as const,
    mode: o.mode,
    lines: Object.freeze(headerLines),
    dataOffset: offset,
    fileBytes: size,
    sampleRateHz: o.sampleRateHz ?? null,
    toleranceSeconds: o.toleranceSeconds ?? null,
    encoding: "utf-8" as const,
  });
  let used = false;
  async function* chunks() {
    for (let at = offset; at < size;) {
      const bytes = await range(at, Math.min(o.chunkBytes, size - at));
      at += bytes.length;
      yield bytes;
    }
  }
  return Object.freeze({
    header,
    headerBytes: () => headerRaw.slice(),
    readBytes: range,
    async *rows(): AsyncGenerator<BioGraphRow> {
      if (used) throw new E("input");
      used = true;
      let previous: number | undefined;
      try {
        for await (const row of readCsvStream(chunks(), {
          kind: "biograph",
          header: false,
          maxBytes: o.maxFileBytes,
          maxRows: o.maxRows,
          maxChunkBytes: o.chunkBytes,
          maxColumns: 2,
          maxCellChars: o.maxCellChars,
          maxRowChars: o.maxCellChars * 2 + 16,
          signal: o.signal,
        })) {
          if (row.type !== "row" || row.cells.length !== 2)
            throw new E("format");
          const cells = row.cells as readonly [string, string],
            numbers = cells.map((c) =>
              numeric.test(c.trim()) ? Number(c.trim()) : NaN,
            );
          if (!numbers.every(Number.isFinite)) throw new E("format");
          const [timeSeconds, value] = numbers;
          if (
            previous !== undefined &&
            (timeSeconds < previous ||
              (o.toleranceSeconds !== undefined &&
                Math.abs(timeSeconds - previous - 1 / o.sampleRateHz!) >
                  o.toleranceSeconds))
          )
            throw new E("format");
          previous = timeSeconds;
          yield Object.freeze({
            index: row.rowIndex,
            lineStart: row.lineStart + 9,
            lineEnd: row.lineEnd + 9,
            cells,
            timeSeconds,
            value,
          });
        }
      } catch (error) {
        if (error instanceof E) throw error;
        if (error instanceof CsvImportError)
          throw new E(error.code === "worker" ? "worker" : error.code);
        throw new E("format");
      }
    },
  });
}
