import { readXmlStream, xmlRecords, type XmlNode } from "../../files/xml.js";
import { HealthImportError, utf8Length } from "../../files/binary.js";
import { ismrmrdXmlSchema } from "./xml-schema.js";
import {
  IsmrmrdXmlError,
  type IsmrmrdXmlOptions,
  type IsmrmrdXmlExtension,
  type IsmrmrdExperimentXml,
  type IsmrmrdImageMeta,
  type IsmrmrdMetaAttributeTypes,
} from "./xml-types.js";
import type { IsmrmrdExperimentHeader } from "./xml-header-types.js";

export const ismrmrdXmlNamespace = "http://www.ismrm.org/ISMRMRD";
const fail = (
  code: ConstructorParameters<typeof IsmrmrdXmlError>[0],
): never => {
  throw new IsmrmrdXmlError(code);
};
const integerOption = (n: number, max: number) =>
  Number.isSafeInteger(n) && n > 0 && n <= max ? n : fail("input");
type Simple = {
  readonly base: string;
  readonly enum?: readonly string[];
  readonly pattern?: string;
};
type Field = {
  readonly name: string;
  readonly type?: string;
  readonly simple?: Simple;
  readonly min: number;
  readonly max: number | null;
  readonly default?: string;
};
type Complex = { readonly mode: string; readonly fields: readonly Field[] };
const schema: Readonly<Record<string, Simple | Complex>> = ismrmrdXmlSchema;
const integerRanges: Readonly<Record<string, readonly [bigint, bigint]>> = {
  "xs:long": [-(1n << 63n), (1n << 63n) - 1n],
  "xs:unsignedLong": [0n, (1n << 64n) - 1n],
  "xs:unsignedInt": [0n, 4294967295n],
  "xs:unsignedShort": [0n, 65535n],
};
const elements = (node: XmlNode) =>
  node.content.filter((n): n is XmlNode => typeof n !== "string");
const leaf = (node: XmlNode): string => {
  if (elements(node).length) fail("schema");
  return node.content.join("");
};
const noMixed = (node: XmlNode) => {
  if (
    node.content.some(
      (n) => typeof n === "string" && !/^[\x20\t\r\n]*$/.test(n),
    )
  )
    fail("schema");
};
const collapse = (s: string) =>
  s.replace(/[\x20\t\r\n]+/g, " ").replace(/^ | $/g, "");

function calendar(s: string, timeOnly: boolean): boolean {
  const m = (
    timeOnly
      ? /^(\d{2}):(\d{2}):(\d{2})(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/
      : /^(-?)(\d{4,})-(\d{2})-(\d{2})(Z|[+-]\d{2}:\d{2})?$/
  ).exec(s);
  if (!m) return false;
  const zone = m[5];
  if (zone && zone !== "Z") {
    const h = Number(zone.slice(1, 3)),
      min = Number(zone.slice(4));
    if (h > 14 || min > 59 || (h === 14 && min !== 0)) return false;
  }
  if (timeOnly) {
    const h = Number(m[1]),
      min = Number(m[2]),
      sec = Number(m[3]);
    return (
      min < 60 &&
      sec < 60 &&
      (h < 24 ||
        (h === 24 && min === 0 && sec === 0 && !/[1-9]/.test(m[4] ?? "")))
    );
  }
  if (m[2].length > 4 && m[2][0] === "0") return false;
  if (!/[1-9]/.test(m[2])) return false; // XSD1.0 has no year zero.
  const year = Number(m[2].slice(-4)); // Gregorian leap cycle depends only on the last four digits.
  const month = Number(m[3]),
    day = Number(m[4]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}
function scalar(type: string, original: string): string | number | bigint {
  if (type === "xs:string") return original;
  const s = collapse(original);
  if (type === "xs:date" || type === "xs:time") {
    if (!calendar(s, type === "xs:time")) fail("value");
    return s;
  }
  if (type === "xs:base64Binary") {
    const b = s.replace(/ /g, "");
    const padding = b.endsWith("==") ? 2 : b.endsWith("=") ? 1 : 0;
    // A single-character scan avoids repeated-group regexp stack growth on large metadata.
    if (b.length % 4 || /[^A-Za-z0-9+/]/.test(b.slice(0, b.length - padding)))
      fail("value");
    const alphabet =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    if (
      (b.endsWith("==") && alphabet.indexOf(b.at(-3)!) % 16) ||
      (b.endsWith("=") && !b.endsWith("==") && alphabet.indexOf(b.at(-2)!) % 4)
    )
      fail("value");
    return original;
  }
  if (type === "xs:float" || type === "xs:double") {
    if (s === "INF") return Infinity;
    if (s === "-INF") return -Infinity;
    if (s === "NaN") return NaN;
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))
      fail("value");
    return type === "xs:float" ? Math.fround(Number(s)) : Number(s);
  }
  if (!/^[+-]?\d+$/.test(s)) fail("value");
  const digits = s.replace(/^[+-]/, "").replace(/^0+/, "") || "0";
  if (digits.length > 20) fail("value");
  const n = BigInt((s[0] === "-" ? "-" : "") + digits);
  const range = integerRanges[type];
  if (!range || n < range[0] || n > range[1]) fail("value");
  return type === "xs:long" || type === "xs:unsignedLong" ? n : Number(n);
}
function simple(desc: Simple, value: string) {
  if (
    (desc.enum && !desc.enum.includes(value)) ||
    (desc.pattern && !new RegExp(desc.pattern).test(value))
  )
    fail("value");
  return scalar(desc.base, value);
}
function project(
  node: XmlNode,
  type: string | Simple,
  path: readonly string[],
  extensions: IsmrmrdXmlExtension[],
  preserve: boolean,
): unknown {
  const desc = typeof type === "string" ? schema[type] : type;
  if (typeof type === "string" && type.startsWith("xs:"))
    return scalar(type, leaf(node));
  if (!desc) return fail("schema");
  if ("base" in desc) return simple(desc, leaf(node));
  noMixed(node);
  const result: Record<string, unknown> = Object.create(null),
    counts = new Map<string, number>();
  let previous = -1;
  for (const child of elements(node)) {
    const i =
      child.namespaceURI === ismrmrdXmlNamespace
        ? desc.fields.findIndex((f) => f.name === child.localName)
        : -1;
    if (i < 0) {
      if (!preserve) fail("schema");
      extensions.push({ path: [...path, child.name], node: child });
      continue;
    }
    if (desc.mode === "sequence" && i < previous) fail("schema");
    previous = i;
    const f = desc.fields[i],
      count = (counts.get(f.name) ?? 0) + 1;
    if (f.max !== null && count > f.max) fail("schema");
    counts.set(f.name, count);
    let value: unknown;
    if (
      f.default !== undefined &&
      !elements(child).length &&
      leaf(child) === ""
    )
      value = scalar(f.type!, f.default);
    else
      value = project(
        child,
        f.type ?? f.simple!,
        [...path, child.name],
        extensions,
        preserve,
      );
    if (f.max === null || f.max > 1) {
      const repeated = (result[f.name] ??= []) as unknown[];
      repeated.push(value);
    } else result[f.name] = value;
  }
  for (const f of desc.fields) {
    if ((counts.get(f.name) ?? 0) < f.min) fail("schema");
    if (f.max === null || f.max > 1) result[f.name] ??= [];
  }
  return result;
}
async function document(
  input: string | Uint8Array,
  options: IsmrmrdXmlOptions,
) {
  if (options.signal?.aborted) fail("aborted");
  const maxBytes = integerOption(options.maxBytes ?? 1048576, 16777216),
    maxNodes = integerOption(options.maxNodes ?? 10000, 100000),
    maxDepth = integerOption(options.maxDepth ?? 32, 64);
  if (
    (options.unknownElements !== undefined &&
      !["reject", "preserve"].includes(options.unknownElements)) ||
    (options.stripFinalNuls !== undefined &&
      typeof options.stripFinalNuls !== "boolean")
  )
    fail("input");
  let raw: Uint8Array;
  if (typeof input === "string") {
    try {
      if (utf8Length(input) > maxBytes) fail("bounds");
    } catch (e) {
      if (e instanceof IsmrmrdXmlError) throw e;
      return fail("xml");
    }
    raw = new TextEncoder().encode(input);
  } else {
    if (
      !(input instanceof Uint8Array) ||
      (typeof SharedArrayBuffer !== "undefined" &&
        input.buffer instanceof SharedArrayBuffer)
    )
      fail("input");
    if (input.length > maxBytes) fail("bounds");
    raw = new Uint8Array(input);
  }
  let rawXml: string;
  try {
    rawXml = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      raw,
    );
  } catch {
    return fail("xml");
  }
  let parseLength = raw.length;
  if (options.stripFinalNuls)
    while (parseLength && raw[parseLength - 1] === 0) parseLength--;
  // Feed views of the single owned input, avoiding a second full UTF-8 encode/snapshot.
  async function* chunks() {
    for (let i = 0; i < parseLength; i += 32768)
      yield raw.subarray(i, Math.min(i + 32768, parseLength));
  }
  let tree: XmlNode | undefined;
  try {
    const events = readXmlStream(chunks(), {
      maxBytes,
      maxDepth,
      maxTokenChars: Math.max(64, maxBytes),
      maxAttributes: 256,
      maxEvents: maxNodes * 8 + 256,
      signal: options.signal,
    });
    for await (const record of xmlRecords(events, (e) => e.depth === 0, {
      maxRecordChars: maxBytes,
      maxRecordNodes: maxNodes,
    })) {
      if (tree) fail("xml");
      tree = record.node;
    }
  } catch (e) {
    if (e instanceof IsmrmrdXmlError) throw e;
    if (e instanceof HealthImportError)
      fail(
        e.code === "aborted"
          ? "aborted"
          : e.code === "capacity"
            ? "bounds"
            : "xml",
      );
    return fail("xml");
  }
  if (!tree) return fail("xml");
  const checkAttributes = (node: XmlNode) => {
    if (
      node.attributes.some(
        (a) =>
          a.namespaceURI === "http://www.w3.org/2001/XMLSchema-instance" &&
          ["type", "nil"].includes(a.localName),
      )
    )
      fail("schema");
    for (const child of elements(node)) checkAttributes(child);
  };
  checkAttributes(tree);
  return { raw, rawXml, tree };
}
/** Parse the complete pinned experiment header profile. Unknown elements reject by default; opt-in preservation never substitutes for required fields. No DTD, entities, schema retrieval, I/O or calibration. */
export async function parseIsmrmrdExperimentXml(
  input: string | Uint8Array,
  options: IsmrmrdXmlOptions = {},
): Promise<IsmrmrdExperimentXml> {
  const d = await document(input, options),
    extensions: IsmrmrdXmlExtension[] = [];
  if (
    d.tree.localName !== "ismrmrdHeader" ||
    d.tree.namespaceURI !== ismrmrdXmlNamespace
  )
    fail("schema");
  const data = project(
    d.tree,
    "ismrmrdHeader",
    [d.tree.name],
    extensions,
    options.unknownElements === "preserve",
  ) as IsmrmrdExperimentHeader;
  return { ...d, data, extensions, profile: "ismrmrd-xsd-98dfbbf" };
}
/** Select the zero-based encoding_space_ref explicitly from the matching experiment. This checks index bounds, not scan identity; the host must associate the correct header/measurement. */
export function ismrmrdExperimentEncoding(
  header: IsmrmrdExperimentXml,
  encodingSpaceRef: number,
) {
  if (
    !Number.isSafeInteger(encodingSpaceRef) ||
    encodingSpaceRef < 0 ||
    encodingSpaceRef >= header.data.encoding.length
  )
    return fail("bounds");
  return header.data.encoding[encodingSpaceRef];
}
/** Parse native no-namespace image MetaContainer XML. Duplicate names/value order and custom names remain intact; no numeric coercion until explicitly requested. */
export async function parseIsmrmrdImageMeta(
  input: string | Uint8Array,
  options: IsmrmrdXmlOptions = {},
): Promise<IsmrmrdImageMeta> {
  const d = await document(input, options),
    extensions: IsmrmrdXmlExtension[] = [];
  if (d.tree.localName !== "ismrmrdMeta" || d.tree.namespaceURI !== "")
    fail("schema");
  noMixed(d.tree);
  const data: { name: string; values: string[] }[] = [];
  const unknown = (node: XmlNode, path: readonly string[]) => {
    if (options.unknownElements !== "preserve") fail("schema");
    extensions.push({ path, node });
  };
  for (const meta of elements(d.tree)) {
    if (meta.localName !== "meta" || meta.namespaceURI !== "") {
      unknown(meta, [d.tree.name, meta.name]);
      continue;
    }
    noMixed(meta);
    let name: string | undefined,
      values: string[] = [];
    for (const child of elements(meta)) {
      if (
        child.namespaceURI !== "" ||
        !["name", "value"].includes(child.localName)
      ) {
        unknown(child, [d.tree.name, meta.name, child.name]);
        continue;
      }
      if (child.localName === "name") {
        if (name !== undefined || values.length) fail("schema");
        name = leaf(child);
      } else {
        if (name === undefined) fail("schema");
        values.push(leaf(child));
      }
    }
    if (name === undefined || !values.length) return fail("schema");
    data.push({ name, values });
  }
  return { ...d, data, extensions, profile: "ismrmrd-meta" };
}
/** Aggregate an exact native name, including all duplicate entries, without mutating or overwriting them. */
export function ismrmrdMetaValues(
  meta: IsmrmrdImageMeta,
  name: string,
): readonly string[] {
  return meta.data.filter((e) => e.name === name).flatMap((e) => e.values);
}
/** Explicit standard-attribute projection; absent returns undefined. Invalid lexical values/cardinality throw a value error. Raw data stays unchanged. ROI_* supports the same explicit projection as ROI. */
export function ismrmrdMetaAttribute<K extends keyof IsmrmrdMetaAttributeTypes>(
  meta: IsmrmrdImageMeta,
  name: K,
): IsmrmrdMetaAttributeTypes[K] | undefined;
export function ismrmrdMetaAttribute(
  meta: IsmrmrdImageMeta,
  name: `ROI_${string}`,
): readonly number[] | undefined;
export function ismrmrdMetaAttribute(
  meta: IsmrmrdImageMeta,
  name: string,
): unknown {
  const values = ismrmrdMetaValues(meta, name);
  if (!values.length) return undefined;
  if (
    [
      "DataRole",
      "SeriesDescription",
      "SeriesDescriptionAdditional",
      "ImageComments",
      "ImageType",
    ].includes(name)
  )
    return values;
  if (name === "LUTFileName") {
    if (values.length !== 1) fail("value");
    return values[0];
  }
  if (["ImageRowDir", "ImageColumnDir", "ImageSliceDir"].includes(name)) {
    if (values.length !== 3) fail("value");
    return values.map((v) => scalar("xs:double", v));
  }
  if (name === "ROI" || name.startsWith("ROI_")) {
    if (values.length < 6 || (values.length - 6) % 2) fail("value");
    return values.map((v) => scalar("xs:double", v));
  }
  if (
    ![
      "WindowCenter",
      "WindowWidth",
      "RescaleIntercept",
      "RescaleSlope",
      "EchoTime",
      "InversionTime",
    ].includes(name)
  )
    fail("input");
  if (values.length !== 1) fail("value");
  return scalar(
    name === "WindowCenter" || name === "WindowWidth" ? "xs:long" : "xs:double",
    values[0],
  );
}
