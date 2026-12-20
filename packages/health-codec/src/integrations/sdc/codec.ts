import { readXml, xmlRecords, type XmlNode } from "../../files/xml.js";
import { utf8Length, HealthImportError } from "../../files/binary.js";
import { sdcSchema } from "./schema.js";
import {
  SdcError,
  type SdcDecodeOptions,
  type SdcDecoded,
  type SdcElement,
  type SdcVersionGroup,
} from "./types.js";
import type { SdcMessageName, SdcTypeMap } from "./model.js";
const fail = (code: ConstructorParameters<typeof SdcError>[0]): never => {
  throw new SdcError(code);
};
const XSI = "http://www.w3.org/2001/XMLSchema-instance",
  XMLNS = "http://www.w3.org/2000/xmlns/";
export const sdcNamespaces = Object.freeze({ ...sdcSchema.namespaces });
interface Field {
  name: string;
  type: string;
  namespace?: string;
  min?: number;
  max?: number | null;
  required?: boolean;
}
interface Shape {
  kind: string;
  base?: string;
  text?: boolean;
  any?: boolean;
  list?: string;
  union?: readonly string[];
  enum?: readonly string[];
  minInclusive?: string;
  maxInclusive?: string;
  minLength?: string;
  attributes?: readonly Field[];
  elements?: readonly Field[];
}
const shapes: Readonly<Record<string, Shape>> = sdcSchema.types;
const elems: Readonly<Record<string, { type: string; namespace: string }>> =
  sdcSchema.elements;
const own = (o: object, k: string) => Object.hasOwn(o, k);
const collapse = (s: string) => s.replace(/[\x20\t\r\n]+/g, " ").trim();
function bound(n: number | undefined, d: number, max: number) {
  n ??= d;
  return Number.isSafeInteger(n) && n > 0 && n <= max ? n : fail("input");
}
/** Exact lexical unsigned integer; never passes through a JavaScript number. */
export function sdcUnsigned(value: string, bits: 32 | 64 = 64): bigint {
  if (
    typeof value !== "string" ||
    !(bits === 32 || bits === 64) ||
    value.length > 128 ||
    !/^[+-]?\d+$/.test(collapse(value))
  )
    return fail("schema");
  const n = BigInt(collapse(value));
  if (n < 0n || n >= 1n << BigInt(bits)) fail("schema");
  return n;
}
function freezeNode(n: XmlNode): XmlNode {
  for (const a of n.attributes) Object.freeze(a);
  Object.freeze(n.attributes);
  for (const c of n.content) if (typeof c !== "string") freezeNode(c);
  Object.freeze(n.content);
  return Object.freeze(n);
}
function nsmap(n: XmlNode, parent: Readonly<Record<string, string>>) {
  const ns = Object.assign(
    Object.create(null),
    { xml: "http://www.w3.org/XML/1998/namespace" },
    parent,
  );
  for (const a of n.attributes)
    if (a.namespaceURI === XMLNS)
      ns[a.name === "xmlns" ? "" : a.localName] = a.value;
  return ns as Record<string, string>;
}
function qname(s: string, ns: Record<string, string>, strict = true): string {
  const a = collapse(s).split(":");
  if (a.length > 2 || a.some((p) => !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(p)))
    return fail("schema");
  const prefix = a.length === 2 ? a[0] : "";
  if (prefix && !own(ns, prefix)) fail("schema");
  const uri = ns[prefix] ?? "";
  const p = Object.keys(sdcNamespaces).find(
    (p) => sdcNamespaces[p as keyof typeof sdcNamespaces] === uri,
  );
  return p
    ? `${p}:${a.at(-1)}`
    : strict
      ? fail("unsupported")
      : "{" + uri + "}" + a.at(-1);
}
function derived(actual: string, base: string): boolean {
  if (actual === base) return true;
  const b = shapes[actual]?.base;
  return !!b && derived(b, base);
}
function calendar(s: string, kind: string): boolean {
  // XML Schema lexical calendar values, including arbitrary positive/negative years; no Date/rounding.
  const tz = "(?:Z|[+-](?:0[0-9]|1[0-3]):[0-5][0-9]|[+-]14:00)?";
  const date = "(-?[0-9]{4,})-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])";
  const time =
    "(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\\.[0-9]+)?|24:00:00(?:\\.0+)?";
  if (kind === "gYear" || kind === "gYearMonth")
    return (
      new RegExp(
        "^-?[0-9]{4,}" +
          (kind === "gYearMonth" ? "-(?:0[1-9]|1[0-2])" : "") +
          tz +
          "$",
      ).test(s) && !/^(-?)0000(?:-|Z|[+-]|$)/.test(s)
    );
  const m = new RegExp(
    "^" + date + (kind === "dateTime" ? "T(?:" + time + ")" : "") + tz + "$",
  ).exec(s);
  if (!m) return false;
  if (m[1].length > 128) fail("bounds");
  const y = BigInt(m[1]);
  if (y === 0n) return false;
  const mo = Number(m[2]),
    day = Number(m[3]),
    leap = y % 4n === 0n && (y % 100n !== 0n || y % 400n === 0n);
  return (
    day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]
  );
}
function scalar(
  value: string,
  type: string,
  ns: Record<string, string>,
  maxList: number,
): unknown {
  const shape = shapes[type];
  if (shape) {
    if (shape.kind !== "simple") return fail("schema");
    if (shape.list) {
      const s = collapse(value);
      let count = 0;
      for (const c of s) if (c === " ") count++;
      if (s && count + 1 > maxList) fail("bounds");
      return Object.freeze(
        s ? s.split(" ").map((x) => scalar(x, shape.list!, ns, maxList)) : [],
      );
    }
    if (shape.union) {
      for (const t of shape.union)
        try {
          return scalar(value, t, ns, maxList);
        } catch (e) {
          if (!(e instanceof SdcError) || e.code === "bounds") throw e;
        }
      return fail("schema");
    }
    const result = scalar(value, shape.base!, ns, maxList),
      v = typeof result === "string" ? collapse(result) : "";
    if (shape.enum && !shape.enum.includes(value)) fail("schema");
    if (
      shape.minLength !== undefined &&
      [...value].length < Number(shape.minLength)
    )
      fail("schema");
    if (shape.minInclusive !== undefined || shape.maxInclusive !== undefined) {
      // All audited inclusive facets are decimal/integer literals; compare exact decimal rational integers.
      const compare = (a: string, b: string) => {
        const aa = decimalParts(a),
          bb = decimalParts(b),
          scale = Math.max(aa.scale, bb.scale);
        return (
          aa.value * 10n ** BigInt(scale - aa.scale) -
          bb.value * 10n ** BigInt(scale - bb.scale)
        );
      };
      if (
        (shape.minInclusive !== undefined &&
          compare(v, shape.minInclusive) < 0n) ||
        (shape.maxInclusive !== undefined &&
          compare(v, shape.maxInclusive) > 0n)
      )
        fail("schema");
    }
    return result;
  }
  const k = type.replace("xsd:", ""),
    s = collapse(value);
  if (!type.startsWith("xsd:")) return fail("unsupported");
  if (k === "unsignedLong" || k === "unsignedInt") {
    sdcUnsigned(s, k === "unsignedLong" ? 64 : 32);
    return value;
  }
  if (k === "long" || k === "int" || k === "integer") {
    if (!/^[+-]?\d+$/.test(s) || s.length > 128) fail("schema");
    const n = BigInt(s),
      bits = k === "long" ? 64n : k === "int" ? 32n : null;
    if (bits && (n < -(1n << (bits - 1n)) || n >= 1n << (bits - 1n)))
      fail("schema");
    return value;
  }
  if (k === "decimal") {
    decimalParts(s);
    return value;
  }
  if (k === "boolean") {
    if (!["true", "false", "0", "1"].includes(s)) fail("schema");
    return value;
  }
  if (k === "duration") {
    if (
      !/^-?P(?=\d|T\d)(?:\d+Y)?(?:\d+M)?(?:\d+D)?(?:T(?=\d)(?:\d+H)?(?:\d+M)?(?:\d+(?:\.\d+)?S)?)?$/.test(
        s,
      )
    )
      fail("schema");
    return value;
  }
  if (["dateTime", "date", "gYearMonth", "gYear"].includes(k)) {
    if (!calendar(s, k)) fail("schema");
    return value;
  }
  if (k === "QName") {
    qname(s, ns, false);
    return value;
  }
  if (k === "language") {
    if (!/^[A-Za-z]{1,8}(?:-[A-Za-z0-9]{1,8})*$/.test(s)) fail("schema");
    return value;
  }
  if (["string", "anySimpleType", "anyURI"].includes(k)) return value;
  return fail("unsupported");
}
function decimalParts(s: string) {
  if (s.length > 4096 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))
    return fail("schema");
  const [a, b = ""] = s.split(".");
  return {
    value: BigInt((a === "+" ? "+0" : a === "-" ? "-0" : a || "0") + b),
    scale: b.length,
  };
}
function makeDecoder(options: SdcDecodeOptions) {
  const maxList = bound(options.maxListItems, 65536, 262144),
    required: XmlNode[] = [];
  const parse = (
    node: XmlNode,
    expected: string,
    parentNS: Record<string, string>,
  ): unknown => {
    const ns = nsmap(node, parentNS),
      xsi = node.attributes.find(
        (a) => a.namespaceURI === XSI && a.localName === "type",
      );
    const type = xsi ? qname(xsi.value, ns) : expected;
    if (!derived(type, expected)) return fail("schema");
    const shape = shapes[type];
    const children = node.content.filter(
      (n): n is XmlNode => typeof n !== "string",
    );
    if (!shape || shape.kind === "simple") {
      if (
        children.length ||
        node.attributes.some(
          (a) =>
            a.namespaceURI !== XMLNS &&
            !(a.namespaceURI === XSI && a.localName === "type"),
        )
      )
        return fail("schema");
      return scalar(node.content.join(""), type, ns, maxList);
    }
    const attributes: Record<string, unknown> = Object.create(null),
      elements: Record<string, unknown> = Object.create(null);
    for (const a of node.attributes) {
      if (
        a.namespaceURI === XMLNS ||
        (a.namespaceURI === XSI &&
          ["type", "schemaLocation", "noNamespaceSchemaLocation"].includes(
            a.localName,
          ))
      )
        continue;
      const f = shape.attributes!.find(
        (f) => f.name === a.localName && !a.namespaceURI,
      );
      if (!f) return fail("schema");
      attributes[f.name] = scalar(a.value, f.type, ns, maxList);
    }
    for (const f of shape.attributes!)
      if (f.required && !own(attributes, f.name)) fail("schema");
    let at = 0;
    for (const f of shape.elements!) {
      const out: unknown[] = [];
      while (
        at < children.length &&
        children[at].localName === f.name &&
        children[at].namespaceURI === f.namespace
      ) {
        if (f.max !== null && out.length >= f.max!) fail("schema");
        out.push(parse(children[at++], f.type, ns));
      }
      if (out.length < (f.min ?? 1)) fail("schema");
      if (f.max === null || f.max! > 1) elements[f.name] = Object.freeze(out);
      else if (out.length) elements[f.name] = out[0];
    }
    const extensions: XmlNode[] = [];
    if (shape.any)
      for (; at < children.length; at++) {
        const c = children[at];
        if (!c.namespaceURI || c.namespaceURI === sdcNamespaces.ext)
          fail("schema");
        // Nested mandatory extension markers also matter; never silently claim understanding.
        const visit = (n: XmlNode) => {
          for (const a of n.attributes)
            if (
              a.namespaceURI === sdcNamespaces.ext &&
              a.localName === "MustUnderstand"
            ) {
              const s = collapse(a.value);
              if (!["true", "false", "0", "1"].includes(s)) fail("schema");
              if (s === "true" || s === "1") {
                if (!options.preserveRequiredExtensions) fail("unsupported");
                required.push(n);
              }
            }
          for (const c of n.content) if (typeof c !== "string") visit(c);
        };
        visit(c);
        extensions.push(c);
      }
    if (
      at !== children.length ||
      (!shape.text &&
        node.content.some((c) => typeof c === "string" && collapse(c)))
    )
      fail("schema");
    return Object.freeze({
      type,
      attributes: Object.freeze(attributes),
      elements: Object.freeze(elements),
      ...(shape.any ? { extensions: Object.freeze(extensions) } : {}),
      ...(shape.text
        ? {
            text: scalar(
              node.content.filter((c) => typeof c === "string").join(""),
              shape.base!,
              ns,
              maxList,
            ),
          }
        : {}),
    });
  };
  return { parse, required };
}
async function document(input: string | Uint8Array, options: SdcDecodeOptions) {
  if (
    !options ||
    typeof options !== "object" ||
    Array.isArray(options) ||
    (options.signal !== undefined &&
      !(options.signal instanceof AbortSignal)) ||
    (options.preserveRequiredExtensions !== undefined &&
      typeof options.preserveRequiredExtensions !== "boolean")
  )
    fail("input");
  const maxBytes = bound(options.maxBytes, 8388608, 16777216),
    maxNodes = bound(options.maxNodes, 100000, 500000);
  if (options.signal?.aborted) fail("aborted");
  if (
    typeof input !== "string" &&
    (!(input instanceof Uint8Array) ||
      (typeof SharedArrayBuffer !== "undefined" &&
        input.buffer instanceof SharedArrayBuffer))
  )
    fail("input");
  if (
    (typeof input === "string" ? utf8Length(input) : input.byteLength) >
    maxBytes
  )
    fail("bounds");
  const raw =
    typeof input === "string"
      ? new TextEncoder().encode(input)
      : new Uint8Array(input);
  try {
    let root: XmlNode | undefined;
    for await (const r of xmlRecords(
      readXml(raw, {
        maxBytes,
        maxDepth: options.maxDepth ?? 64,
        maxEvents: maxNodes * 4,
        maxTokenChars: Math.max(64, Math.min(maxBytes, 16777216)),
        signal: options.signal,
      }),
      (e) => e.depth === 0,
      { maxRecordChars: maxBytes, maxRecordNodes: maxNodes },
    ))
      root = r.node;
    if (!root) fail("schema");
    return { raw, root: freezeNode(root!) };
  } catch (e) {
    if (e instanceof SdcError) throw e;
    if (e instanceof HealthImportError)
      throw new SdcError(
        options.signal?.aborted
          ? "aborted"
          : e.code === "capacity"
            ? "bounds"
            : "schema",
      );
    throw new SdcError("schema");
  }
}
/** Decode a pinned BICEPS type from an explicitly supplied element. No discovery,fetch,DOM or schema execution. */
export async function decodeSdcElement<T extends keyof SdcTypeMap>(
  input: string | Uint8Array,
  type: T,
  options: SdcDecodeOptions = {},
): Promise<SdcElement<T>> {
  if (typeof type !== "string" || !own(shapes, type)) fail("input");
  const { raw, root } = await document(input, options),
    decoder = makeDecoder(options);
  const value = decoder.parse(root, type, Object.create(null)) as SdcTypeMap[T];
  return Object.freeze({
    value,
    raw,
    requiredExtensions: Object.freeze(decoder.required),
  });
}
/** SOAP 1.2 envelope or bare BICEPS message. Returns fully typed expected fields alongside exact input bytes. */
export async function decodeSdcMessage<
  N extends SdcMessageName = SdcMessageName,
>(
  input: string | Uint8Array,
  options: SdcDecodeOptions & { readonly expected?: N } = {},
): Promise<SdcDecoded<N>> {
  const { raw, root } = await document(input, options);
  let node = root,
    ns: Record<string, string> = Object.create(null);
  if (
    root.namespaceURI === "http://www.w3.org/2003/05/soap-envelope" &&
    root.localName === "Envelope"
  ) {
    ns = nsmap(root, ns);
    const children = root.content.filter(
      (c): c is XmlNode => typeof c !== "string",
    );
    if (
      root.content.some((c) => typeof c === "string" && collapse(c)) ||
      children.length < 1 ||
      children.length > 2 ||
      children.at(-1)?.localName !== "Body" ||
      children.some((c) => c.namespaceURI !== root.namespaceURI) ||
      (children.length === 2 && children[0].localName !== "Header")
    )
      fail("schema");
    const body = children.at(-1)!;
    ns = nsmap(body, ns);
    const parts = body.content.filter(
      (c): c is XmlNode => typeof c !== "string",
    );
    if (
      parts.length !== 1 ||
      body.content.some((c) => typeof c === "string" && collapse(c))
    )
      fail("schema");
    node = parts[0];
  }
  const key = `msg:${node.localName}`,
    entry = elems[key];
  if (
    !entry ||
    node.namespaceURI !== sdcNamespaces.msg ||
    (options.expected !== undefined && options.expected !== node.localName)
  )
    fail("schema");
  const decoder = makeDecoder(options),
    message = decoder.parse(node, entry.type, ns) as SdcDecoded<N>["message"];
  const a = (message as unknown as { attributes: Record<string, string> })
    .attributes;
  const version: SdcVersionGroup | null =
    a.SequenceId !== undefined
      ? Object.freeze({
          sequenceId: a.SequenceId,
          instanceId:
            a.InstanceId === undefined ? null : sdcUnsigned(a.InstanceId),
          mdibVersion:
            a.MdibVersion === undefined ? 0n : sdcUnsigned(a.MdibVersion),
        })
      : null;
  return Object.freeze({
    name: node.localName as N,
    message,
    raw,
    version,
    requiredExtensions: Object.freeze(decoder.required),
  }) as SdcDecoded<N>;
}
