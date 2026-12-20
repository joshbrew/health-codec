import {
  fileBytes,
  HealthImportError,
  importInteger,
  type BinaryFileSource,
} from "../../files/binary.js";
import { readCsvStream } from "../../files/csv.js";
import { readXml, xmlRecords, type XmlEvent } from "../../files/xml.js";
import {
  unisensAttribute,
  unisensChildren,
  unisensNamespace,
  unisensTypes,
} from "./metadata.js";
import type {
  UnisensOptions,
  UnisensEntry,
  UnisensDataType,
  UnisensArrays,
  UnisensBlock,
  UnisensEvent,
  UnisensRawRow,
  UnisensNumericBlock,
} from "./types.js";
const factories = {
  int8: (n: number) => new Int8Array(n),
  uint8: (n: number) => new Uint8Array(n),
  int16: (n: number) => new Int16Array(n),
  uint16: (n: number) => new Uint16Array(n),
  int32: (n: number) => new Int32Array(n),
  uint32: (n: number) => new Uint32Array(n),
  float: (n: number) => new Float32Array(n),
  double: (n: number) => new Float64Array(n),
  int64: (n: number) => new BigInt64Array(n),
  uint64: (n: number) => new BigUint64Array(n),
};
type Typed = UnisensArrays[UnisensDataType];
const assign = (a: Typed, i: number, value: number | bigint) => {
  (a as unknown as { [i: number]: number | bigint })[i] = value;
};
function numeric(
  value: string,
  type: UnisensDataType,
  decimal = ".",
): number | bigint {
  let text = value.trim();
  if (decimal !== ".") {
    if (text.includes(".")) throw new HealthImportError("format");
    text = text.replaceAll(decimal, ".");
  }
  if (type === "int64" || type === "uint64") {
    if (!/^[+-]?\d{1,20}$/.test(text)) throw new HealthImportError("format");
    const n = BigInt(text),
      signed = type === "int64";
    if (
      n < (signed ? -(1n << 63n) : 0n) ||
      n >= (signed ? 1n << 63n : 1n << 64n)
    )
      throw new HealthImportError("format");
    return n;
  }
  let n: number;
  if (text === "NaN") n = NaN;
  else if (text === "INF" || text === "Infinity") n = Infinity;
  else if (text === "-INF" || text === "-Infinity") n = -Infinity;
  else {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text))
      throw new HealthImportError("format");
    n = Number(text);
    if (!Number.isFinite(n)) throw new HealthImportError("format");
  }
  if (type === "float" || type === "double") {
    if (
      type === "float" &&
      Number.isFinite(n) &&
      !Number.isFinite(Math.fround(n))
    )
      throw new HealthImportError("format");
    return n;
  }
  const bits = unisensTypes[type] * 8,
    signed = !type.startsWith("u");
  if (
    !Number.isInteger(n) ||
    n < (signed ? -(2 ** (bits - 1)) : 0) ||
    n >= (signed ? 2 ** (bits - 1) : 2 ** bits)
  )
    throw new HealthImportError("format");
  return n;
}
function stamp(text: string, csv = false): bigint | number {
  text = text.trim();
  if (/^[+-]?\d+$/.test(text) && text.length <= 21) {
    const n = BigInt(text);
    if (n >= -(1n << 63n) && n < 1n << 63n) return n;
  }
  if (csv) throw new HealthImportError("format");
  const n = numeric(text, "double");
  if (typeof n !== "number" || !Number.isFinite(n))
    throw new HealthImportError("format");
  return n;
}
function physical(
  values: Typed,
  entry: UnisensEntry,
  enabled: boolean | undefined,
) {
  if (!enabled) return undefined;
  if (entry.baseline === undefined || entry.lsbValue === undefined)
    throw new HealthImportError("unsupported");
  const out = new Float64Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (
      typeof v === "bigint" &&
      (v > BigInt(Number.MAX_SAFE_INTEGER) ||
        v < BigInt(Number.MIN_SAFE_INTEGER))
    )
      throw new HealthImportError("unsupported");
    out[i] = (Number(v) - entry.baseline) * entry.lsbValue;
  }
  return out;
}
function binaryValue(
  v: DataView,
  p: number,
  t: UnisensDataType,
  little: boolean,
): number | bigint {
  switch (t) {
    case "int8":
      return v.getInt8(p);
    case "uint8":
      return v.getUint8(p);
    case "int16":
      return v.getInt16(p, little);
    case "uint16":
      return v.getUint16(p, little);
    case "int32":
      return v.getInt32(p, little);
    case "uint32":
      return v.getUint32(p, little);
    case "float":
      return v.getFloat32(p, little);
    case "double":
      return v.getFloat64(p, little);
    case "int64":
      return v.getBigInt64(p, little);
    case "uint64":
      return v.getBigUint64(p, little);
  }
}
function eventText(
  bytes: Uint8Array,
  encoding: UnisensOptions["eventTextEncoding"],
) {
  if (!encoding) return;
  let end = bytes.length;
  while (end && bytes[end - 1] === 0) end--;
  const raw = bytes.subarray(0, end);
  if (encoding === "utf-8") {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new HealthImportError("format");
    }
  }
  const chunks: string[] = [];
  for (let p = 0; p < raw.length; p += 8192)
    chunks.push(String.fromCharCode(...raw.subarray(p, p + 8192)));
  return chunks.join("");
}
export function unisensLimits(o: UnisensOptions) {
  return {
    bytes: importInteger(o.maxReadBytes ?? 1024 ** 2, 1024, 16 * 1024 ** 2),
    rows: importInteger(o.rowsPerBlock ?? 1024, 1, 65536),
    file: importInteger(
      o.maxFileBytes ?? 8 * 1024 ** 3,
      0,
      Number.MAX_SAFE_INTEGER,
    ),
    text: importInteger(o.maxTextRecordChars ?? 1024 ** 2, 64, 16 * 1024 ** 2),
  };
}
function empty(
  entry: UnisensEntry,
  firstRow: number,
  done = true,
): UnisensBlock {
  if (entry.kind === "event")
    return {
      kind: "event",
      entry,
      firstRow,
      rowCount: 0,
      done,
      raw: new Uint8Array(),
      events: [],
    };
  const type = entry.dataType ?? "double";
  return {
    kind: entry.kind,
    entry,
    firstRow,
    rowCount: 0,
    done,
    raw: new Uint8Array(),
    dataType: type,
    channels: entry.channels.map((name) => ({
      name,
      digital: factories[type](0),
    })),
    ...(entry.kind === "values" ? { sampleStamps: new BigInt64Array(0) } : {}),
  } as UnisensNumericBlock;
}
/** Binary rows are decoded at exact manifest widths;all original range bytes remain attached. */
async function* binary(
  source: BinaryFileSource,
  entry: UnisensEntry,
  o: UnisensOptions,
  from: number,
  to?: number,
): AsyncGenerator<UnisensBlock> {
  const limit = unisensLimits(o),
    type = entry.dataType ?? "double",
    channels = entry.channels.length,
    width = unisensTypes[type],
    rowBytes =
      entry.kind === "event"
        ? 8 + entry.typeLength! + entry.commentLength!
        : (entry.kind === "values" ? 8 : 0) + channels * width;
  if (!Number.isSafeInteger(rowBytes) || rowBytes < 1 || source.size % rowBytes)
    throw new HealthImportError("format");
  if (rowBytes > limit.bytes) throw new HealthImportError("capacity");
  const total = source.size / rowBytes,
    end = to ?? total;
  if (from > total || end > total || end < from)
    throw new HealthImportError("input");
  const rowCost =
      entry.kind === "event"
        ? rowBytes * 4 + 128
        : rowBytes * 2 + (o.physical ? channels * 8 : 0),
    batch = Math.min(limit.rows, Math.floor(limit.bytes / rowCost));
  if (!batch) throw new HealthImportError("capacity");
  if (from === end) {
    yield empty(entry, from);
    return;
  }
  for (let first = from; first < end; first += batch) {
    const count = Math.min(batch, end - first),
      raw = new Uint8Array(
        await fileBytes(source, first * rowBytes, count * rowBytes, o.signal),
      ),
      v = new DataView(raw.buffer),
      little = entry.format.endian === "LITTLE";
    if (entry.kind === "event") {
      const events: UnisensEvent[] = [];
      for (let r = 0; r < count; r++) {
        const at = r * rowBytes,
          typeBytes = raw.slice(at + 8, at + 8 + entry.typeLength!),
          commentBytes = raw.slice(at + 8 + entry.typeLength!, at + rowBytes);
        events.push({
          sampleStamp: v.getBigInt64(at, little),
          type: eventText(typeBytes, o.eventTextEncoding),
          comment: eventText(commentBytes, o.eventTextEncoding),
          typeBytes,
          commentBytes,
        });
      }
      yield {
        kind: "event",
        entry,
        firstRow: first,
        rowCount: count,
        done: first + count === end,
        raw,
        events,
      };
    } else {
      const timestamps =
          entry.kind === "values" ? new BigInt64Array(count) : undefined,
        arrays = entry.channels.map(() => factories[type](count));
      for (let r = 0; r < count; r++) {
        const at = r * rowBytes;
        if (timestamps) timestamps[r] = v.getBigInt64(at, little);
        for (let c = 0; c < channels; c++)
          assign(
            arrays[c],
            r,
            binaryValue(v, at + (timestamps ? 8 : 0) + c * width, type, little),
          );
      }
      yield {
        kind: entry.kind,
        entry,
        firstRow: first,
        rowCount: count,
        done: first + count === end,
        raw,
        dataType: type,
        channels: entry.channels.map((name, c) => ({
          name,
          digital: arrays[c],
          ...(o.physical ? { physical: physical(arrays[c], entry, true) } : {}),
        })),
        ...(timestamps ? { sampleStamps: timestamps } : {}),
      } as UnisensNumericBlock;
    }
  }
}
interface TextRow {
  readonly raw: UnisensRawRow;
  readonly values?: readonly string[];
  readonly event?: { type: string; comment?: string };
  readonly sampleStampText?: string;
  readonly cost: number;
}
async function* textRows(
  source: BinaryFileSource,
  entry: UnisensEntry,
  o: UnisensOptions,
): AsyncGenerator<TextRow> {
  const limit = unisensLimits(o);
  if (!source.size) return;
  if (entry.format.kind === "csv") {
    async function* chunks() {
      for (let p = 0; p < source.size; p += Math.min(32768, limit.bytes))
        yield await fileBytes(
          source,
          p,
          Math.min(32768, limit.bytes, source.size - p),
          o.signal,
        );
    }
    for await (const row of readCsvStream(chunks(), {
      kind: "unisens",
      header: false,
      delimiter: entry.format.separator as "," | ";" | "\t",
      columnPolicy: "preserve-ragged",
      maxBytes: Math.max(1, limit.file),
      maxRows: 100000000,
      maxColumns: 4096,
      maxCellChars: limit.text,
      maxRowChars: limit.text,
      signal: o.signal,
    })) {
      if (row.type !== "row") continue;
      const cells = row.cells;
      const expected =
        entry.kind === "event"
          ? 2
          : entry.channels.length + (entry.kind === "values" ? 1 : 0);
      if (
        cells.length < expected ||
        cells.length > expected + (entry.kind === "event" ? 1 : 0)
      )
        throw new HealthImportError("format");
      yield {
        raw: {
          kind: "csv",
          cells,
          lineStart: row.lineStart,
          lineEnd: row.lineEnd,
        },
        sampleStampText: entry.kind === "signal" ? undefined : cells[0],
        ...(entry.kind === "event"
          ? { event: { type: cells[1], comment: cells[2] } }
          : { values: entry.kind === "values" ? cells.slice(1) : cells }),
        cost: cells.reduce((n, c) => n + c.length * 2 + 32, 128),
      };
    }
    return;
  }
  const rootName =
      entry.kind === "signal"
        ? "signal"
        : entry.kind === "values"
          ? "values"
          : "events",
    rowName =
      entry.kind === "signal"
        ? "sample"
        : entry.kind === "values"
          ? "value"
          : "event";
  let root = false,
    namespace = "";
  async function* checked(): AsyncGenerator<XmlEvent> {
    for await (const e of readXml(source, {
      maxBytes: Math.max(1, limit.file),
      signal: o.signal,
      maxTokenChars: limit.text,
      maxDepth: 16,
      maxEvents: 100000000,
    })) {
      if (e.kind === "start" && e.depth === 0) {
        if (
          root ||
          e.localName !== rootName ||
          !["", `${unisensNamespace}/${rootName}`].includes(e.namespaceURI)
        )
          throw new HealthImportError("format");
        root = true;
        namespace = e.namespaceURI;
      }
      if (
        e.kind === "start" &&
        e.depth === 1 &&
        (e.namespaceURI !== namespace || e.localName !== rowName)
      )
        throw new HealthImportError("unsupported");
      yield e;
    }
    if (!root) throw new HealthImportError("format");
  }
  for await (const record of xmlRecords(checked(), (e) => e.depth === 1, {
    maxRecordChars: limit.text,
    maxRecordNodes: Math.min(10000, entry.channels.length + 16),
  })) {
    const n = record.node,
      sampleStampText =
        entry.kind === "signal"
          ? undefined
          : unisensAttribute(n, "sampleStamp");
    if (entry.kind !== "signal" && sampleStampText === undefined)
      throw new HealthImportError("format");
    const raw: UnisensRawRow = { kind: "xml", node: n, rawXml: record.rawXml };
    if (entry.kind === "event") {
      const type = unisensAttribute(n, "type");
      if (type === undefined || unisensChildren(n).length)
        throw new HealthImportError("format");
      yield {
        raw,
        sampleStampText,
        event: { type, comment: unisensAttribute(n, "comment") },
        cost: record.rawXml.length * 2 + 256,
      };
    } else {
      const data = unisensChildren(n, "data");
      if (
        data.length !== entry.channels.length ||
        unisensChildren(n).length !== data.length ||
        data.some((d) => d.content.some((c) => typeof c !== "string"))
      )
        throw new HealthImportError("format");
      yield {
        raw,
        sampleStampText,
        values: data.map((d) => d.content.join("")),
        cost: record.rawXml.length * 2 + 256 + data.length * 32,
      };
    }
  }
}
async function* text(
  source: BinaryFileSource,
  entry: UnisensEntry,
  o: UnisensOptions,
  from: number,
  to?: number,
): AsyncGenerator<UnisensBlock> {
  const limit = unisensLimits(o),
    type = entry.dataType ?? "double",
    iterator = textRows(source, entry, o)[Symbol.asyncIterator]();
  let index = 0,
    pending = await iterator.next(),
    first = from,
    done = false;
  try {
    while (index < from && !pending.done) {
      pending = await iterator.next();
      index++;
    }
    if (index !== from) throw new HealthImportError("input");
    while (!done) {
      const rows: TextRow[] = [];
      let cost = 0;
      while (
        !pending.done &&
        (to === undefined || index < to) &&
        rows.length < limit.rows
      ) {
        const row = pending.value;
        if (rows.length && cost + row.cost > limit.bytes) break;
        rows.push(row);
        cost += row.cost;
        index++;
        if (to === undefined || index < to) pending = await iterator.next();
      }
      done = !!pending.done || (to !== undefined && index === to);
      if (pending.done && to !== undefined && index < to)
        throw new HealthImportError("input");
      const base = {
        entry,
        firstRow: first,
        rowCount: rows.length,
        done,
        raw: rows.map((r) => r.raw),
      };
      if (entry.kind === "event")
        yield {
          ...base,
          kind: "event",
          events: rows.map((r) => ({
            sampleStamp: stamp(r.sampleStampText!, entry.format.kind === "csv"),
            sampleStampText: r.sampleStampText,
            type: r.event!.type,
            comment: r.event!.comment,
          })),
        };
      else {
        const arrays = entry.channels.map(() => factories[type](rows.length));
        for (let r = 0; r < rows.length; r++)
          for (let c = 0; c < arrays.length; c++)
            assign(
              arrays[c],
              r,
              numeric(
                rows[r].values![c],
                type,
                entry.format.kind === "csv"
                  ? entry.format.decimalSeparator
                  : ".",
              ),
            );
        yield {
          ...base,
          kind: entry.kind,
          dataType: type,
          channels: entry.channels.map((name, c) => ({
            name,
            digital: arrays[c],
            ...(o.physical
              ? { physical: physical(arrays[c], entry, true) }
              : {}),
          })),
          ...(entry.kind === "values"
            ? {
                sampleStamps: rows.map((r) =>
                  stamp(r.sampleStampText!, entry.format.kind === "csv"),
                ),
              }
            : {}),
        } as UnisensNumericBlock;
      }
      first = index;
      if (!rows.length && !done) throw new HealthImportError("format");
    }
  } finally {
    await iterator.return?.(undefined);
  }
}
/** Selected entries keep separate row indices and time bases. No modality/clock inference from filenames. */
export async function* readUnisensEntry(
  source: BinaryFileSource,
  entry: UnisensEntry,
  o: UnisensOptions,
  range: { fromRow?: number; toRow?: number } = {},
): AsyncGenerator<UnisensBlock> {
  if (
    o.physical &&
    entry.kind !== "event" &&
    (entry.baseline === undefined || entry.lsbValue === undefined)
  )
    throw new HealthImportError("unsupported");
  const limits = unisensLimits(o);
  importInteger(source.size, 0, limits.file);
  const from = importInteger(range.fromRow ?? 0, 0, Number.MAX_SAFE_INTEGER),
    to =
      range.toRow === undefined
        ? undefined
        : importInteger(range.toRow, from, Number.MAX_SAFE_INTEGER);
  if (entry.kind === "custom" || entry.format.kind === "custom")
    throw new HealthImportError("unsupported");
  if (entry.format.kind === "binary") yield* binary(source, entry, o, from, to);
  else yield* text(source, entry, o, from, to);
}
