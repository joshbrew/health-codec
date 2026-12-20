import { readXml, xmlRecords, type XmlNode } from "../../files/xml.js";
import {
  binaryFile,
  fileBytes,
  HealthImportError,
  importInteger,
  type BinaryFileSource,
} from "../../files/binary.js";
import type {
  UnisensInput,
  UnisensHeader,
  UnisensEntry,
  UnisensDataType,
  UnisensOptions,
  UnisensFormat,
} from "./types.js";
export const unisensNamespace = "http://www.unisens.org/unisens2.0";
export const unisensTypes = {
  int8: 1,
  uint8: 1,
  int16: 2,
  uint16: 2,
  int32: 4,
  uint32: 4,
  float: 4,
  double: 8,
  int64: 8,
  uint64: 8,
} as const;
export const unisensAttribute = (n: XmlNode, key: string) =>
  n.attributes.find((a) => a.name === key && a.namespaceURI === "")?.value;
export const unisensChildren = (n: XmlNode, name?: string) =>
  n.content.filter(
    (c): c is XmlNode =>
      typeof c !== "string" &&
      c.namespaceURI === n.namespaceURI &&
      (!name || c.localName === name),
  );
const required = (n: XmlNode, k: string) => {
  const v = unisensAttribute(n, k);
  if (v === undefined) throw new HealthImportError("format");
  return v;
};
export function unisensFilename(id: string) {
  if (
    typeof id !== "string" ||
    !/^[A-Za-z0-9_.-]{1,254}$/.test(id) ||
    id === "." ||
    id === ".." ||
    /[.]$/.test(id) ||
    /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(id)
  )
    throw new HealthImportError("input");
  return id;
}
export const unisensFile = (input: UnisensInput): BinaryFileSource =>
  input instanceof Uint8Array ||
  (typeof Blob !== "undefined" && input instanceof Blob)
    ? binaryFile(input)
    : (input as BinaryFileSource);
const number = (v: string) => {
  v = v.trim();
  if (
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v) ||
    !Number.isFinite(Number(v))
  )
    throw new HealthImportError("format");
  return Number(v);
};
function validStart(value: string) {
  if (value.length > 128) return false;
  const m =
    /^(-?\d{4,9})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d+)?(?:(Z)|([+-])(\d\d):(\d\d))?$/.exec(
      value,
    );
  if (!m) return false;
  const y = Number(m[1]),
    month = Number(m[2]),
    day = Number(m[3]),
    h = Number(m[4]),
    min = Number(m[5]),
    s = Number(m[6]),
    oh = Number(m[10] ?? 0),
    om = Number(m[11] ?? 0),
    leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0),
    days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return (
    y !== 0 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= days[month - 1] &&
    h <= 24 &&
    min <= 59 &&
    s <= 59 &&
    (h !== 24 || (min === 0 && s === 0 && (!m[7] || /^\.0+$/.test(m[7])))) &&
    oh <= 14 &&
    om <= 59 &&
    (oh !== 14 || om === 0)
  );
}
export async function readUnisensHeader(
  input: UnisensInput,
  options: UnisensOptions = {},
): Promise<UnisensHeader> {
  const max = importInteger(
      options.maxHeaderBytes ?? 4 * 1024 ** 2,
      1,
      16 * 1024 ** 2,
    ),
    source = unisensFile(input);
  importInteger(source.size, 0, Number.MAX_SAFE_INTEGER);
  if (source.size > max) throw new HealthImportError("capacity");
  const raw = new Uint8Array(
    await fileBytes(source, 0, source.size, options.signal),
  );
  let node: XmlNode | undefined;
  for await (const record of xmlRecords(
    readXml(raw, {
      signal: options.signal,
      maxBytes: max,
      maxDepth: 64,
      maxEvents: 100000,
      maxTokenChars: Math.max(64, max),
    }),
    (e) => e.depth === 0,
    { maxRecordChars: max, maxRecordNodes: 100000 },
  )) {
    if (node) throw new HealthImportError("format");
    node = record.node;
  }
  if (
    !node ||
    node.localName !== "unisens" ||
    node.namespaceURI !== unisensNamespace ||
    required(node, "version") !== "2.0"
  )
    throw new HealthImportError("unsupported");
  const entries: UnisensEntry[] = [],
    groups: UnisensHeader["groups"][number][] = [],
    ids = new Set<string>(),
    maxEntries = importInteger(options.maxEntries ?? 1024, 1, 4096),
    maxChannels = importInteger(options.maxChannels ?? 256, 1, 4096);
  for (const child of unisensChildren(node)) {
    if (child.localName === "group") {
      const refs = unisensChildren(child, "groupEntry").map((c) =>
        unisensFilename(required(c, "ref")),
      );
      groups.push({
        id: required(child, "id"),
        refs,
        comment: unisensAttribute(child, "comment"),
        node: child,
      });
      continue;
    }
    const kinds: Record<string, UnisensEntry["kind"]> = {
      signalEntry: "signal",
      valuesEntry: "values",
      eventEntry: "event",
      customEntry: "custom",
    };
    const kind = kinds[child.localName];
    if (!Object.hasOwn(kinds, child.localName)) continue;
    if (entries.length >= maxEntries) throw new HealthImportError("capacity");
    const id = unisensFilename(required(child, "id"));
    if (ids.has(id) || id.toLowerCase() === "unisens.xml")
      throw new HealthImportError("format");
    ids.add(id);
    const formats = unisensChildren(child).filter((c) =>
      [
        "binFileFormat",
        "csvFileFormat",
        "xmlFileFormat",
        "customFileFormat",
      ].includes(c.localName),
    );
    if (formats.length !== 1) throw new HealthImportError("format");
    const f = formats[0],
      formatKind = (
        {
          binFileFormat: "binary",
          csvFileFormat: "csv",
          xmlFileFormat: "xml",
          customFileFormat: "custom",
        } as const
      )[
        f.localName as
          | "binFileFormat"
          | "csvFileFormat"
          | "xmlFileFormat"
          | "customFileFormat"
      ];
    const endian = unisensAttribute(f, "endianess") ?? "LITTLE";
    if (!["LITTLE", "BIG"].includes(endian))
      throw new HealthImportError("unsupported");
    let separator = unisensAttribute(f, "separator") ?? ";";
    if (separator === "\\t") separator = "\t";
    const decimalSeparator = unisensAttribute(f, "decimalSeparator") ?? ".";
    if (
      formatKind === "csv" &&
      (![",", ";", "\t"].includes(separator) ||
        ![".", ","].includes(decimalSeparator) ||
        separator === decimalSeparator)
    )
      throw new HealthImportError("unsupported");
    const format: UnisensFormat = {
      kind: formatKind,
      endian: endian as "LITTLE" | "BIG",
      separator,
      decimalSeparator,
      attributes: f.attributes,
    };
    const channels = unisensChildren(child, "channel").map((c) =>
      required(c, "name"),
    );
    if (channels.length > maxChannels) throw new HealthImportError("capacity");
    if ((kind === "signal" || kind === "values") && !channels.length)
      throw new HealthImportError("format");
    const entry: Record<string, unknown> = {
      kind,
      id,
      channels,
      format,
      node: child,
    };
    for (const key of [
      "name",
      "contentClass",
      "source",
      "sourceId",
      "comment",
      "unit",
    ]) {
      const v = unisensAttribute(child, key);
      if (v !== undefined) entry[key] = v;
    }
    const dtype = unisensAttribute(child, "dataType");
    if (dtype !== undefined) {
      if (!Object.hasOwn(unisensTypes, dtype))
        throw new HealthImportError("unsupported");
      entry.dataType = dtype as UnisensDataType;
    }
    if (
      formatKind === "binary" &&
      (kind === "signal" || kind === "values") &&
      !dtype
    )
      throw new HealthImportError("format");
    for (const key of [
      "sampleRate",
      "baseline",
      "lsbValue",
      "adcZero",
      "adcResolution",
      "typeLength",
      "commentLength",
    ]) {
      const raw = unisensAttribute(child, key);
      if (raw !== undefined) {
        const v = number(raw);
        if (
          [
            "baseline",
            "adcZero",
            "adcResolution",
            "typeLength",
            "commentLength",
          ].includes(key) &&
          (!Number.isSafeInteger(v) ||
            v < (["baseline", "adcZero"].includes(key) ? -2147483648 : 0) ||
            v > 2147483647)
        )
          throw new HealthImportError("format");
        entry[key] = v;
      }
    }
    if (
      kind !== "custom" &&
      (!(typeof entry.sampleRate === "number") || entry.sampleRate <= 0)
    )
      throw new HealthImportError("format");
    if (kind === "event" && formatKind === "binary") {
      entry.typeLength ??= 1;
      entry.commentLength ??= 10;
    }
    entries.push(entry as unknown as UnisensEntry);
  }
  const groupIds = new Set<string>();
  for (const g of groups) {
    if (groupIds.has(g.id) || g.refs.some((id) => !ids.has(id)))
      throw new HealthImportError("format");
    groupIds.add(g.id);
  }
  const timestampStart = required(node, "timestampStart");
  if (!validStart(timestampStart)) throw new HealthImportError("format");
  const duration = unisensAttribute(node, "duration"),
    customAttributes = unisensChildren(node, "customAttributes").flatMap((n) =>
      unisensChildren(n, "customAttribute").map((a) => ({
        key: unisensAttribute(a, "key"),
        value: unisensAttribute(a, "value"),
      })),
    );
  return {
    version: "2.0",
    measurementId: required(node, "measurementId"),
    timestampStart,
    ...(duration === undefined ? {} : { duration: number(duration) }),
    comment: unisensAttribute(node, "comment"),
    entries,
    groups,
    customAttributes,
    node,
    raw,
  };
}
