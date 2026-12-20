// src/integrations/unisens/types.ts
var UnisensError = class extends Error {
  constructor(code) {
    super(`Unisens: ${code}`);
    this.code = code;
    this.name = "UnisensError";
  }
  code;
};

// src/integrations/unisens/metadata.ts
import { readXml, xmlRecords } from "./xml.js";
import {
  binaryFile,
  fileBytes,
  HealthImportError,
  importInteger
} from "./binary.js";
var unisensNamespace = "http://www.unisens.org/unisens2.0";
var unisensTypes = {
  int8: 1,
  uint8: 1,
  int16: 2,
  uint16: 2,
  int32: 4,
  uint32: 4,
  float: 4,
  double: 8,
  int64: 8,
  uint64: 8
};
var unisensAttribute = (n, key) => n.attributes.find((a) => a.name === key && a.namespaceURI === "")?.value;
var unisensChildren = (n, name) => n.content.filter(
  (c) => typeof c !== "string" && c.namespaceURI === n.namespaceURI && (!name || c.localName === name)
);
var required = (n, k) => {
  const v = unisensAttribute(n, k);
  if (v === void 0) throw new HealthImportError("format");
  return v;
};
function unisensFilename(id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_.-]{1,254}$/.test(id) || id === "." || id === ".." || /[.]$/.test(id) || /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(id))
    throw new HealthImportError("input");
  return id;
}
var unisensFile = (input) => input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
var number = (v) => {
  v = v.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v) || !Number.isFinite(Number(v)))
    throw new HealthImportError("format");
  return Number(v);
};
function validStart(value) {
  if (value.length > 128) return false;
  const m = /^(-?\d{4,9})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d+)?(?:(Z)|([+-])(\d\d):(\d\d))?$/.exec(
    value
  );
  if (!m) return false;
  const y = Number(m[1]), month = Number(m[2]), day = Number(m[3]), h = Number(m[4]), min = Number(m[5]), s = Number(m[6]), oh = Number(m[10] ?? 0), om = Number(m[11] ?? 0), leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0), days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return y !== 0 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1] && h <= 24 && min <= 59 && s <= 59 && (h !== 24 || min === 0 && s === 0 && (!m[7] || /^\.0+$/.test(m[7]))) && oh <= 14 && om <= 59 && (oh !== 14 || om === 0);
}
async function readUnisensHeader(input, options = {}) {
  const max = importInteger(
    options.maxHeaderBytes ?? 4 * 1024 ** 2,
    1,
    16 * 1024 ** 2
  ), source = unisensFile(input);
  importInteger(source.size, 0, Number.MAX_SAFE_INTEGER);
  if (source.size > max) throw new HealthImportError("capacity");
  const raw = new Uint8Array(
    await fileBytes(source, 0, source.size, options.signal)
  );
  let node;
  for await (const record of xmlRecords(
    readXml(raw, {
      signal: options.signal,
      maxBytes: max,
      maxDepth: 64,
      maxEvents: 1e5,
      maxTokenChars: Math.max(64, max)
    }),
    (e) => e.depth === 0,
    { maxRecordChars: max, maxRecordNodes: 1e5 }
  )) {
    if (node) throw new HealthImportError("format");
    node = record.node;
  }
  if (!node || node.localName !== "unisens" || node.namespaceURI !== unisensNamespace || required(node, "version") !== "2.0")
    throw new HealthImportError("unsupported");
  const entries = [], groups = [], ids = /* @__PURE__ */ new Set(), maxEntries = importInteger(options.maxEntries ?? 1024, 1, 4096), maxChannels = importInteger(options.maxChannels ?? 256, 1, 4096);
  for (const child of unisensChildren(node)) {
    if (child.localName === "group") {
      const refs = unisensChildren(child, "groupEntry").map(
        (c) => unisensFilename(required(c, "ref"))
      );
      groups.push({
        id: required(child, "id"),
        refs,
        comment: unisensAttribute(child, "comment"),
        node: child
      });
      continue;
    }
    const kinds = {
      signalEntry: "signal",
      valuesEntry: "values",
      eventEntry: "event",
      customEntry: "custom"
    };
    const kind = kinds[child.localName];
    if (!Object.hasOwn(kinds, child.localName)) continue;
    if (entries.length >= maxEntries) throw new HealthImportError("capacity");
    const id = unisensFilename(required(child, "id"));
    if (ids.has(id) || id.toLowerCase() === "unisens.xml")
      throw new HealthImportError("format");
    ids.add(id);
    const formats = unisensChildren(child).filter(
      (c) => [
        "binFileFormat",
        "csvFileFormat",
        "xmlFileFormat",
        "customFileFormat"
      ].includes(c.localName)
    );
    if (formats.length !== 1) throw new HealthImportError("format");
    const f = formats[0], formatKind = {
      binFileFormat: "binary",
      csvFileFormat: "csv",
      xmlFileFormat: "xml",
      customFileFormat: "custom"
    }[f.localName];
    const endian = unisensAttribute(f, "endianess") ?? "LITTLE";
    if (!["LITTLE", "BIG"].includes(endian))
      throw new HealthImportError("unsupported");
    let separator = unisensAttribute(f, "separator") ?? ";";
    if (separator === "\\t") separator = "	";
    const decimalSeparator = unisensAttribute(f, "decimalSeparator") ?? ".";
    if (formatKind === "csv" && (![",", ";", "	"].includes(separator) || ![".", ","].includes(decimalSeparator) || separator === decimalSeparator))
      throw new HealthImportError("unsupported");
    const format = {
      kind: formatKind,
      endian,
      separator,
      decimalSeparator,
      attributes: f.attributes
    };
    const channels = unisensChildren(child, "channel").map(
      (c) => required(c, "name")
    );
    if (channels.length > maxChannels) throw new HealthImportError("capacity");
    if ((kind === "signal" || kind === "values") && !channels.length)
      throw new HealthImportError("format");
    const entry = {
      kind,
      id,
      channels,
      format,
      node: child
    };
    for (const key of [
      "name",
      "contentClass",
      "source",
      "sourceId",
      "comment",
      "unit"
    ]) {
      const v = unisensAttribute(child, key);
      if (v !== void 0) entry[key] = v;
    }
    const dtype = unisensAttribute(child, "dataType");
    if (dtype !== void 0) {
      if (!Object.hasOwn(unisensTypes, dtype))
        throw new HealthImportError("unsupported");
      entry.dataType = dtype;
    }
    if (formatKind === "binary" && (kind === "signal" || kind === "values") && !dtype)
      throw new HealthImportError("format");
    for (const key of [
      "sampleRate",
      "baseline",
      "lsbValue",
      "adcZero",
      "adcResolution",
      "typeLength",
      "commentLength"
    ]) {
      const raw2 = unisensAttribute(child, key);
      if (raw2 !== void 0) {
        const v = number(raw2);
        if ([
          "baseline",
          "adcZero",
          "adcResolution",
          "typeLength",
          "commentLength"
        ].includes(key) && (!Number.isSafeInteger(v) || v < (["baseline", "adcZero"].includes(key) ? -2147483648 : 0) || v > 2147483647))
          throw new HealthImportError("format");
        entry[key] = v;
      }
    }
    if (kind !== "custom" && (!(typeof entry.sampleRate === "number") || entry.sampleRate <= 0))
      throw new HealthImportError("format");
    if (kind === "event" && formatKind === "binary") {
      entry.typeLength ??= 1;
      entry.commentLength ??= 10;
    }
    entries.push(entry);
  }
  const groupIds = /* @__PURE__ */ new Set();
  for (const g of groups) {
    if (groupIds.has(g.id) || g.refs.some((id) => !ids.has(id)))
      throw new HealthImportError("format");
    groupIds.add(g.id);
  }
  const timestampStart = required(node, "timestampStart");
  if (!validStart(timestampStart)) throw new HealthImportError("format");
  const duration = unisensAttribute(node, "duration"), customAttributes = unisensChildren(node, "customAttributes").flatMap(
    (n) => unisensChildren(n, "customAttribute").map((a) => ({
      key: unisensAttribute(a, "key"),
      value: unisensAttribute(a, "value")
    }))
  );
  return {
    version: "2.0",
    measurementId: required(node, "measurementId"),
    timestampStart,
    ...duration === void 0 ? {} : { duration: number(duration) },
    comment: unisensAttribute(node, "comment"),
    entries,
    groups,
    customAttributes,
    node,
    raw
  };
}

// src/integrations/unisens/recording.ts
import { CsvImportError } from "./csv.js";
import {
  HealthImportError as HealthImportError3,
  importInteger as importInteger3
} from "./binary.js";

// src/integrations/unisens/entry.ts
import {
  fileBytes as fileBytes2,
  HealthImportError as HealthImportError2,
  importInteger as importInteger2
} from "./binary.js";
import { readCsvStream } from "./csv.js";
import { readXml as readXml2, xmlRecords as xmlRecords2 } from "./xml.js";
var factories = {
  int8: (n) => new Int8Array(n),
  uint8: (n) => new Uint8Array(n),
  int16: (n) => new Int16Array(n),
  uint16: (n) => new Uint16Array(n),
  int32: (n) => new Int32Array(n),
  uint32: (n) => new Uint32Array(n),
  float: (n) => new Float32Array(n),
  double: (n) => new Float64Array(n),
  int64: (n) => new BigInt64Array(n),
  uint64: (n) => new BigUint64Array(n)
};
var assign = (a, i, value) => {
  a[i] = value;
};
function numeric(value, type, decimal = ".") {
  let text2 = value.trim();
  if (decimal !== ".") {
    if (text2.includes(".")) throw new HealthImportError2("format");
    text2 = text2.replaceAll(decimal, ".");
  }
  if (type === "int64" || type === "uint64") {
    if (!/^[+-]?\d{1,20}$/.test(text2)) throw new HealthImportError2("format");
    const n2 = BigInt(text2), signed2 = type === "int64";
    if (n2 < (signed2 ? -(1n << 63n) : 0n) || n2 >= (signed2 ? 1n << 63n : 1n << 64n))
      throw new HealthImportError2("format");
    return n2;
  }
  let n;
  if (text2 === "NaN") n = NaN;
  else if (text2 === "INF" || text2 === "Infinity") n = Infinity;
  else if (text2 === "-INF" || text2 === "-Infinity") n = -Infinity;
  else {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text2))
      throw new HealthImportError2("format");
    n = Number(text2);
    if (!Number.isFinite(n)) throw new HealthImportError2("format");
  }
  if (type === "float" || type === "double") {
    if (type === "float" && Number.isFinite(n) && !Number.isFinite(Math.fround(n)))
      throw new HealthImportError2("format");
    return n;
  }
  const bits = unisensTypes[type] * 8, signed = !type.startsWith("u");
  if (!Number.isInteger(n) || n < (signed ? -(2 ** (bits - 1)) : 0) || n >= (signed ? 2 ** (bits - 1) : 2 ** bits))
    throw new HealthImportError2("format");
  return n;
}
function stamp(text2, csv = false) {
  text2 = text2.trim();
  if (/^[+-]?\d+$/.test(text2) && text2.length <= 21) {
    const n2 = BigInt(text2);
    if (n2 >= -(1n << 63n) && n2 < 1n << 63n) return n2;
  }
  if (csv) throw new HealthImportError2("format");
  const n = numeric(text2, "double");
  if (typeof n !== "number" || !Number.isFinite(n))
    throw new HealthImportError2("format");
  return n;
}
function physical(values, entry, enabled) {
  if (!enabled) return void 0;
  if (entry.baseline === void 0 || entry.lsbValue === void 0)
    throw new HealthImportError2("unsupported");
  const out = new Float64Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (typeof v === "bigint" && (v > BigInt(Number.MAX_SAFE_INTEGER) || v < BigInt(Number.MIN_SAFE_INTEGER)))
      throw new HealthImportError2("unsupported");
    out[i] = (Number(v) - entry.baseline) * entry.lsbValue;
  }
  return out;
}
function binaryValue(v, p, t, little) {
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
function eventText(bytes, encoding) {
  if (!encoding) return;
  let end = bytes.length;
  while (end && bytes[end - 1] === 0) end--;
  const raw = bytes.subarray(0, end);
  if (encoding === "utf-8") {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new HealthImportError2("format");
    }
  }
  const chunks = [];
  for (let p = 0; p < raw.length; p += 8192)
    chunks.push(String.fromCharCode(...raw.subarray(p, p + 8192)));
  return chunks.join("");
}
function unisensLimits(o) {
  return {
    bytes: importInteger2(o.maxReadBytes ?? 1024 ** 2, 1024, 16 * 1024 ** 2),
    rows: importInteger2(o.rowsPerBlock ?? 1024, 1, 65536),
    file: importInteger2(
      o.maxFileBytes ?? 8 * 1024 ** 3,
      0,
      Number.MAX_SAFE_INTEGER
    ),
    text: importInteger2(o.maxTextRecordChars ?? 1024 ** 2, 64, 16 * 1024 ** 2)
  };
}
function empty(entry, firstRow, done = true) {
  if (entry.kind === "event")
    return {
      kind: "event",
      entry,
      firstRow,
      rowCount: 0,
      done,
      raw: new Uint8Array(),
      events: []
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
      digital: factories[type](0)
    })),
    ...entry.kind === "values" ? { sampleStamps: new BigInt64Array(0) } : {}
  };
}
async function* binary(source, entry, o, from, to) {
  const limit = unisensLimits(o), type = entry.dataType ?? "double", channels = entry.channels.length, width = unisensTypes[type], rowBytes = entry.kind === "event" ? 8 + entry.typeLength + entry.commentLength : (entry.kind === "values" ? 8 : 0) + channels * width;
  if (!Number.isSafeInteger(rowBytes) || rowBytes < 1 || source.size % rowBytes)
    throw new HealthImportError2("format");
  if (rowBytes > limit.bytes) throw new HealthImportError2("capacity");
  const total = source.size / rowBytes, end = to ?? total;
  if (from > total || end > total || end < from)
    throw new HealthImportError2("input");
  const rowCost = entry.kind === "event" ? rowBytes * 4 + 128 : rowBytes * 2 + (o.physical ? channels * 8 : 0), batch = Math.min(limit.rows, Math.floor(limit.bytes / rowCost));
  if (!batch) throw new HealthImportError2("capacity");
  if (from === end) {
    yield empty(entry, from);
    return;
  }
  for (let first = from; first < end; first += batch) {
    const count = Math.min(batch, end - first), raw = new Uint8Array(
      await fileBytes2(source, first * rowBytes, count * rowBytes, o.signal)
    ), v = new DataView(raw.buffer), little = entry.format.endian === "LITTLE";
    if (entry.kind === "event") {
      const events = [];
      for (let r = 0; r < count; r++) {
        const at = r * rowBytes, typeBytes = raw.slice(at + 8, at + 8 + entry.typeLength), commentBytes = raw.slice(at + 8 + entry.typeLength, at + rowBytes);
        events.push({
          sampleStamp: v.getBigInt64(at, little),
          type: eventText(typeBytes, o.eventTextEncoding),
          comment: eventText(commentBytes, o.eventTextEncoding),
          typeBytes,
          commentBytes
        });
      }
      yield {
        kind: "event",
        entry,
        firstRow: first,
        rowCount: count,
        done: first + count === end,
        raw,
        events
      };
    } else {
      const timestamps = entry.kind === "values" ? new BigInt64Array(count) : void 0, arrays = entry.channels.map(() => factories[type](count));
      for (let r = 0; r < count; r++) {
        const at = r * rowBytes;
        if (timestamps) timestamps[r] = v.getBigInt64(at, little);
        for (let c = 0; c < channels; c++)
          assign(
            arrays[c],
            r,
            binaryValue(v, at + (timestamps ? 8 : 0) + c * width, type, little)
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
          ...o.physical ? { physical: physical(arrays[c], entry, true) } : {}
        })),
        ...timestamps ? { sampleStamps: timestamps } : {}
      };
    }
  }
}
async function* textRows(source, entry, o) {
  const limit = unisensLimits(o);
  if (!source.size) return;
  if (entry.format.kind === "csv") {
    async function* chunks() {
      for (let p = 0; p < source.size; p += Math.min(32768, limit.bytes))
        yield await fileBytes2(
          source,
          p,
          Math.min(32768, limit.bytes, source.size - p),
          o.signal
        );
    }
    for await (const row of readCsvStream(chunks(), {
      kind: "unisens",
      header: false,
      delimiter: entry.format.separator,
      columnPolicy: "preserve-ragged",
      maxBytes: Math.max(1, limit.file),
      maxRows: 1e8,
      maxColumns: 4096,
      maxCellChars: limit.text,
      maxRowChars: limit.text,
      signal: o.signal
    })) {
      if (row.type !== "row") continue;
      const cells = row.cells;
      const expected = entry.kind === "event" ? 2 : entry.channels.length + (entry.kind === "values" ? 1 : 0);
      if (cells.length < expected || cells.length > expected + (entry.kind === "event" ? 1 : 0))
        throw new HealthImportError2("format");
      yield {
        raw: {
          kind: "csv",
          cells,
          lineStart: row.lineStart,
          lineEnd: row.lineEnd
        },
        sampleStampText: entry.kind === "signal" ? void 0 : cells[0],
        ...entry.kind === "event" ? { event: { type: cells[1], comment: cells[2] } } : { values: entry.kind === "values" ? cells.slice(1) : cells },
        cost: cells.reduce((n, c) => n + c.length * 2 + 32, 128)
      };
    }
    return;
  }
  const rootName = entry.kind === "signal" ? "signal" : entry.kind === "values" ? "values" : "events", rowName = entry.kind === "signal" ? "sample" : entry.kind === "values" ? "value" : "event";
  let root = false, namespace = "";
  async function* checked() {
    for await (const e of readXml2(source, {
      maxBytes: Math.max(1, limit.file),
      signal: o.signal,
      maxTokenChars: limit.text,
      maxDepth: 16,
      maxEvents: 1e8
    })) {
      if (e.kind === "start" && e.depth === 0) {
        if (root || e.localName !== rootName || !["", `${unisensNamespace}/${rootName}`].includes(e.namespaceURI))
          throw new HealthImportError2("format");
        root = true;
        namespace = e.namespaceURI;
      }
      if (e.kind === "start" && e.depth === 1 && (e.namespaceURI !== namespace || e.localName !== rowName))
        throw new HealthImportError2("unsupported");
      yield e;
    }
    if (!root) throw new HealthImportError2("format");
  }
  for await (const record of xmlRecords2(checked(), (e) => e.depth === 1, {
    maxRecordChars: limit.text,
    maxRecordNodes: Math.min(1e4, entry.channels.length + 16)
  })) {
    const n = record.node, sampleStampText = entry.kind === "signal" ? void 0 : unisensAttribute(n, "sampleStamp");
    if (entry.kind !== "signal" && sampleStampText === void 0)
      throw new HealthImportError2("format");
    const raw = { kind: "xml", node: n, rawXml: record.rawXml };
    if (entry.kind === "event") {
      const type = unisensAttribute(n, "type");
      if (type === void 0 || unisensChildren(n).length)
        throw new HealthImportError2("format");
      yield {
        raw,
        sampleStampText,
        event: { type, comment: unisensAttribute(n, "comment") },
        cost: record.rawXml.length * 2 + 256
      };
    } else {
      const data = unisensChildren(n, "data");
      if (data.length !== entry.channels.length || unisensChildren(n).length !== data.length || data.some((d) => d.content.some((c) => typeof c !== "string")))
        throw new HealthImportError2("format");
      yield {
        raw,
        sampleStampText,
        values: data.map((d) => d.content.join("")),
        cost: record.rawXml.length * 2 + 256 + data.length * 32
      };
    }
  }
}
async function* text(source, entry, o, from, to) {
  const limit = unisensLimits(o), type = entry.dataType ?? "double", iterator = textRows(source, entry, o)[Symbol.asyncIterator]();
  let index = 0, pending = await iterator.next(), first = from, done = false;
  try {
    while (index < from && !pending.done) {
      pending = await iterator.next();
      index++;
    }
    if (index !== from) throw new HealthImportError2("input");
    while (!done) {
      const rows = [];
      let cost = 0;
      while (!pending.done && (to === void 0 || index < to) && rows.length < limit.rows) {
        const row = pending.value;
        if (rows.length && cost + row.cost > limit.bytes) break;
        rows.push(row);
        cost += row.cost;
        index++;
        if (to === void 0 || index < to) pending = await iterator.next();
      }
      done = !!pending.done || to !== void 0 && index === to;
      if (pending.done && to !== void 0 && index < to)
        throw new HealthImportError2("input");
      const base = {
        entry,
        firstRow: first,
        rowCount: rows.length,
        done,
        raw: rows.map((r) => r.raw)
      };
      if (entry.kind === "event")
        yield {
          ...base,
          kind: "event",
          events: rows.map((r) => ({
            sampleStamp: stamp(r.sampleStampText, entry.format.kind === "csv"),
            sampleStampText: r.sampleStampText,
            type: r.event.type,
            comment: r.event.comment
          }))
        };
      else {
        const arrays = entry.channels.map(() => factories[type](rows.length));
        for (let r = 0; r < rows.length; r++)
          for (let c = 0; c < arrays.length; c++)
            assign(
              arrays[c],
              r,
              numeric(
                rows[r].values[c],
                type,
                entry.format.kind === "csv" ? entry.format.decimalSeparator : "."
              )
            );
        yield {
          ...base,
          kind: entry.kind,
          dataType: type,
          channels: entry.channels.map((name, c) => ({
            name,
            digital: arrays[c],
            ...o.physical ? { physical: physical(arrays[c], entry, true) } : {}
          })),
          ...entry.kind === "values" ? {
            sampleStamps: rows.map(
              (r) => stamp(r.sampleStampText, entry.format.kind === "csv")
            )
          } : {}
        };
      }
      first = index;
      if (!rows.length && !done) throw new HealthImportError2("format");
    }
  } finally {
    await iterator.return?.(void 0);
  }
}
async function* readUnisensEntry(source, entry, o, range = {}) {
  if (o.physical && entry.kind !== "event" && (entry.baseline === void 0 || entry.lsbValue === void 0))
    throw new HealthImportError2("unsupported");
  const limits = unisensLimits(o);
  importInteger2(source.size, 0, limits.file);
  const from = importInteger2(range.fromRow ?? 0, 0, Number.MAX_SAFE_INTEGER), to = range.toRow === void 0 ? void 0 : importInteger2(range.toRow, from, Number.MAX_SAFE_INTEGER);
  if (entry.kind === "custom" || entry.format.kind === "custom")
    throw new HealthImportError2("unsupported");
  if (entry.format.kind === "binary") yield* binary(source, entry, o, from, to);
  else yield* text(source, entry, o, from, to);
}

// src/integrations/unisens/recording.ts
var owners = /* @__PURE__ */ new WeakSet();
var unisensFailure = (e) => e instanceof UnisensError ? e : e instanceof HealthImportError3 || e instanceof CsvImportError ? new UnisensError(e.code === "worker" ? "transport" : e.code) : new UnisensError("transport");
function freeze(value) {
  if (value && typeof value === "object" && !ArrayBuffer.isView(value)) {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
}
function unisensFiles(header, files) {
  const pinned = { ...files };
  let closed = false;
  return {
    header,
    get closed() {
      return closed;
    },
    openEntry(id) {
      if (closed) throw new UnisensError("closed");
      if (!Object.hasOwn(pinned, id)) throw new UnisensError("input");
      return pinned[id];
    },
    close() {
      closed = true;
    }
  };
}
function createUnisens(source, input = {}) {
  if (!source || !["object", "function"].includes(typeof source))
    throw new UnisensError("input");
  const options = { ...input }, limits = unisensLimits(options), timeout = importInteger3(options.timeoutMs ?? 3e4, 1, 3e5), closeTimeout = importInteger3(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxConcurrent = importInteger3(options.maxConcurrentReads ?? 8, 1, 64);
  if (options.physical !== void 0 && typeof options.physical !== "boolean" || options.eventTextEncoding !== void 0 && !["utf-8", "latin1"].includes(options.eventTextEncoding))
    throw new UnisensError("input");
  const life = new AbortController(), pending = /* @__PURE__ */ new Set(), files = /* @__PURE__ */ new Map(), active = /* @__PURE__ */ new Map();
  let closed = false, header, closing, failure;
  let ownedSource, openEntry, sourceClose;
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new UnisensError("closed");
  };
  function close(error) {
    if (closing) return closing;
    if (error) failure ??= error;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    life.abort();
    const cleanup = Promise.resolve().then(async () => {
      await Promise.allSettled([...pending]);
      await Promise.allSettled(
        [...active.values()].map((i) => i.return(void 0))
      );
      let forced = false;
      try {
        const r = await sourceClose?.();
        if (r && typeof r === "object" && "forced" in r && r.forced === true)
          forced = true;
        if (ownedSource?.closed === false) forced = true;
      } catch {
        forced = true;
      }
      if (!forced) ownedSource && owners.delete(ownedSource);
      return { forced };
    });
    closing = new Promise((resolve) => {
      const t = setTimeout(() => resolve({ forced: true }), closeTimeout);
      void cleanup.then(
        (r) => {
          clearTimeout(t);
          resolve(r);
        },
        () => {
          clearTimeout(t);
          resolve({ forced: true });
        }
      );
    });
    return closing;
  }
  async function operation(work) {
    check();
    if (pending.size >= maxConcurrent) throw new UnisensError("busy");
    let timer, abort = () => {
    };
    const stop = new Promise((_, reject) => {
      abort = () => reject(failure ?? new UnisensError("closed"));
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        const error = new UnisensError("deadline");
        void close(error);
        reject(error);
      }, timeout);
    });
    const task = track(
      Promise.resolve().then(() => {
        check();
        return work();
      })
    );
    try {
      const r = await Promise.race([task, stop]);
      check();
      return r;
    } catch (e) {
      const clean = unisensFailure(e);
      if (!["input", "busy", "unsupported"].includes(clean.code))
        void close(clean);
      throw clean;
    } finally {
      if (timer) clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
    }
  }
  const aborted = () => {
    void close(new UnisensError("aborted"));
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  const ready = operation(async () => {
    const opened = await (typeof source === "function" ? source(life.signal) : source);
    if (!opened || typeof opened.openEntry !== "function" || opened.closed)
      throw new UnisensError("input");
    if (owners.has(opened)) throw new UnisensError("ownership");
    owners.add(opened);
    ownedSource = opened;
    openEntry = opened.openEntry.bind(opened);
    sourceClose = opened.close?.bind(opened);
    check();
    header = await readUnisensHeader(opened.header, {
      ...options,
      signal: life.signal
    });
    for (const e of header.entries) freeze(e);
  });
  void ready.catch((e) => {
    void close(unisensFailure(e));
  });
  if (options.signal?.aborted) aborted();
  async function file(id) {
    await ready;
    check();
    unisensFilename(id);
    if (!header.entries.some((e) => e.id === id))
      throw new UnisensError("input");
    let p = files.get(id);
    if (!p) {
      p = Promise.resolve().then(async () => {
        check();
        const input2 = await openEntry(id, life.signal);
        check();
        const value = unisensFile(input2);
        importInteger3(value.size, 0, limits.file);
        if (typeof value.read !== "function") throw new UnisensError("input");
        const size = value.size;
        return {
          size,
          async read(offset, length, signal) {
            check();
            if (value.size !== size) throw new UnisensError("format");
            const bytes = await value.read(offset, length, signal);
            check();
            return bytes;
          }
        };
      });
      files.set(id, p);
    }
    return p;
  }
  return {
    ready,
    get closed() {
      return closed;
    },
    metadata() {
      check();
      if (!header) throw new UnisensError("busy");
      return structuredClone(header);
    },
    blocks(id, range = {}) {
      const pinned = { ...range };
      let iterator;
      let generator;
      generator = (async function* () {
        check();
        unisensFilename(id);
        if (active.has(id)) throw new UnisensError("busy");
        active.set(id, generator);
        try {
          const source2 = await operation(() => file(id));
          const entry = header.entries.find((e) => e.id === id);
          iterator = readUnisensEntry(
            source2,
            entry,
            { ...options, signal: life.signal },
            pinned
          );
          for (; ; ) {
            const next = await operation(() => iterator.next());
            if (next.done) break;
            yield next.value;
            if (next.value.done) break;
          }
        } finally {
          await iterator?.return(void 0);
          if (active.get(id) === generator) active.delete(id);
        }
      })();
      let reading = false;
      const wrapped = {
        async next(...args) {
          if (reading) throw new UnisensError("busy");
          reading = true;
          try {
            return await generator.next(...args);
          } finally {
            reading = false;
          }
        },
        return: (value) => generator.return(value),
        throw: (error) => generator.throw(error),
        [Symbol.asyncIterator]() {
          return this;
        }
      };
      return wrapped;
    },
    readRaw(id, offset, length) {
      importInteger3(offset, 0, Number.MAX_SAFE_INTEGER);
      importInteger3(length, 0, limits.bytes);
      return operation(async () => {
        const source2 = await file(id);
        if (offset + length > source2.size) throw new UnisensError("truncated");
        const bytes = await source2.read(offset, length, life.signal);
        if (!(bytes instanceof Uint8Array) || bytes.length !== length || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer)
          throw new UnisensError("truncated");
        return new Uint8Array(bytes);
      });
    },
    close: () => close()
  };
}
async function openUnisens(source, options = {}) {
  const recording = createUnisens(source, options);
  try {
    await recording.ready;
    return recording;
  } catch (e) {
    await recording.close();
    throw e;
  }
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/unisens/device.ts
function terminal(block) {
  const base = {
    ...block,
    firstRow: block.firstRow + block.rowCount,
    rowCount: 0,
    done: true,
    raw: block.raw instanceof Uint8Array ? new Uint8Array() : []
  };
  if (block.kind === "event") return { ...base, kind: "event", events: [] };
  return {
    ...base,
    kind: block.kind,
    channels: block.channels.map((c) => ({
      ...c,
      digital: c.digital.slice(0, 0),
      ...c.physical ? { physical: new Float64Array(0) } : {}
    })),
    ...block.sampleStamps ? {
      sampleStamps: block.sampleStamps instanceof BigInt64Array ? new BigInt64Array(0) : []
    } : {}
  };
}
function unisensDevice(mapping, input) {
  const source = createSource(input.source), allowed = [
    "eeg",
    "ecg",
    "eog",
    "emg",
    "ppg",
    "eda",
    "temperature",
    "pressure",
    "bloodPressure",
    "respiration",
    "heartRate",
    "hrv",
    "oxygenSaturation",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "activity",
    "power",
    "nirs",
    "events"
  ];
  if (!mapping || typeof mapping !== "object" || !Object.keys(mapping).length || typeof input.open !== "function")
    throw new UnisensError("input");
  const selections = Object.entries(mapping).map(([metric, value]) => {
    if (!allowed.includes(metric) || !value || typeof value !== "object")
      throw new UnisensError("input");
    const selected = {
      ...value,
      channels: value.channels?.map((c) => ({ ...c }))
    };
    unisensFilename(selected.id);
    return [metric, selected];
  });
  if (new Set(selections.map(([, s]) => s.id)).size !== selections.length)
    throw new UnisensError("input");
  const parser = {
    ...input.parser,
    timeoutMs: input.timeoutMs ?? input.parser?.timeoutMs,
    closeTimeoutMs: input.closeTimeoutMs ?? input.parser?.closeTimeoutMs
  }, open = input.open;
  const routes = Object.fromEntries(
    selections.map(([metric, selection]) => [
      metric,
      {
        readerKey: selection.id,
        read: (c) => c.read(selection.id),
        select: (r) => {
          const b = r.block;
          if (b.entry.id !== selection.id) return;
          if (metric === "events") {
            if (b.kind !== "event") return;
            const clockId = `unisens:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId, b.entry.id])}`, events = b.events.flatMap(
              (e) => e.type === void 0 ? [] : [
                {
                  clock: typeof e.sampleStamp === "bigint" ? {
                    kind: "sample",
                    index: e.sampleStamp,
                    sampleRateHz: b.entry.sampleRate,
                    clockId
                  } : {
                    kind: "device",
                    value: e.sampleStampText ?? String(e.sampleStamp),
                    unit: "sample-stamp",
                    clockId
                  },
                  code: { system: "unisens:event-type", value: e.type }
                }
              ]
            );
            return { data: { events }, raw: [r], done: b.done };
          }
          if (b.kind === "event") return;
          return selection.channels ? {
            ...b,
            channels: selection.channels.map((c) => b.channels[c.index])
          } : b;
        }
      }
    ])
  );
  return pullDevice({
    id: "unisens:recording",
    transport: "file",
    routes,
    isDone: (r) => r.block.done,
    connect: (_unused, signal) => {
      const recording = createUnisens(open, { ...parser, signal }), iterators = /* @__PURE__ */ new Map(), ended = /* @__PURE__ */ new Map();
      return {
        ...recording,
        get closed() {
          return recording.closed;
        },
        async read(id) {
          await recording.ready;
          if (recording.closed) throw new UnisensError("closed");
          if (ended.has(id)) return { source, block: terminal(ended.get(id)) };
          let iterator = iterators.get(id);
          if (!iterator) {
            const s = selections.find(([, s2]) => s2.id === id)?.[1];
            if (!s) throw new UnisensError("input");
            iterator = recording.blocks(id, {
              fromRow: s.fromRow,
              toRow: s.toRow
            });
            iterators.set(id, iterator);
          }
          const next = await iterator.next();
          if (next.done) throw new UnisensError("format");
          if (next.value.done) {
            ended.set(id, terminal(next.value));
            await iterator.return(void 0);
          }
          return { source, block: next.value };
        }
      };
    },
    validate: (c) => {
      const header = c.metadata();
      for (const [metric, s] of selections) {
        const e = header.entries.find((e2) => e2.id === s.id);
        if (!e || metric === "events" && e.kind !== "event" || metric !== "events" && !["signal", "values"].includes(e.kind) || s.dataType && (e.dataType ?? "double") !== s.dataType)
          throw new UnisensError("unsupported");
        if (s.channels && (!s.channels.length || new Set(s.channels.map((c2) => c2.index)).size !== s.channels.length || s.channels.some(
          (c2) => !Number.isInteger(c2.index) || c2.index < 0 || c2.index >= e.channels.length || e.channels[c2.index] !== c2.name
        )))
          throw new UnisensError("input");
      }
    }
  });
}
export {
  UnisensError,
  createUnisens,
  openUnisens,
  readUnisensHeader,
  unisensDevice,
  unisensFiles,
  unisensNamespace
};
