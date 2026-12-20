export type Hl7V2ErrorCode =
  "input" | "format" | "capacity" | "unsupported" | "truncated" | "failed";
export class Hl7V2Error extends Error {
  constructor(readonly code: Hl7V2ErrorCode) {
    super(`HL7 v2 ${code}`);
    this.name = "Hl7V2Error";
  }
}
export interface Hl7Delimiters {
  readonly field: string;
  readonly component: string;
  readonly repetition: string;
  readonly escape: string;
  readonly subcomponent: string;
  readonly truncation: string | null;
}
export interface Hl7Segment {
  readonly name: string;
  readonly raw: string;
  /** fields[0] is HL7 field1. MSH explicitly includes its field separator as field1 and encoding characters as field2. Trailing empties survive. */
  readonly fields: readonly string[];
}
/** One canonical host-selected encoding name. Native MSH-18 spelling is retained separately. */
export type Hl7Encoding = "ascii" | "utf-8" | "iso-8859-1";
export interface Hl7Message {
  readonly raw: Uint8Array;
  readonly text: string;
  readonly encoding: Hl7Encoding;
  readonly delimiters: Hl7Delimiters;
  readonly segments: readonly Hl7Segment[];
  readonly header: {
    readonly sendingApplication: string;
    readonly sendingFacility: string;
    readonly receivingApplication: string;
    readonly receivingFacility: string;
    readonly timestamp: string;
    readonly messageType: string;
    readonly controlId: string;
    readonly processingId: string;
    readonly version: string;
    readonly characterSet: string;
    readonly acceptAckType: string;
    readonly applicationAckType: string;
  };
}
export interface Hl7ParseOptions {
  /** Strict ASCII by default. Explicit UTF-8 accepts blank/UNICODE UTF-8 MSH-18;
   * explicit ISO-8859-1 accepts blank/8859/1/ISO8859_1. Exact byte-to-codepoint
   * mapping, including C1; never WHATWG Windows-1252 substitution or auto-detection. */
  readonly encoding?: Hl7Encoding;
  /** Default 1 MiB; inclusive range 16 bytes–16 MiB. Input is copied once to retain original wire bytes. */
  readonly maxMessageBytes?: number;
  /** Default 4096; inclusive range 1–16384. */
  readonly maxSegments?: number;
  /** Total fields, including MSH-1/2. Default 65536; inclusive range 12–1048576. */
  readonly maxFields?: number;
  /** Default 1024; inclusive range 12–4096. Empty and trailing fields count toward the limit. */
  readonly maxFieldsPerSegment?: number;
}
const bound = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new Hl7V2Error("input");
  return n;
};
/** Internal output encoder shared by ACK generation. Rejects unrepresentable
 * single-byte characters rather than truncating or changing the wire encoding. */
export function encodeHl7Text(text: string, encoding: Hl7Encoding): Uint8Array {
  if (encoding === "utf-8") return new TextEncoder().encode(text);
  const bytes = new Uint8Array(text.length),
    max = encoding === "ascii" ? 127 : 255;
  for (let i = 0; i < text.length; i++) {
    const value = text.charCodeAt(i);
    if (value > max) throw new Hl7V2Error("unsupported");
    bytes[i] = value;
  }
  return bytes;
}
export function hl7Bytes(bytes: Uint8Array, max: number) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new Hl7V2Error("input");
  if (bytes.length > max) throw new Hl7V2Error("capacity");
  return bytes;
}
function split(value: string, separator: string, escape: string, max: number) {
  const out: string[] = [];
  let start = 0,
    escaped = false;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === escape) {
      escaped = !escaped;
      continue;
    }
    if (!escaped && value[i] === separator) {
      if (out.length + 1 >= max) throw new Hl7V2Error("capacity");
      out.push(value.slice(start, i));
      start = i + 1;
    }
  }
  if (escaped) throw new Hl7V2Error("format");
  out.push(value.slice(start));
  return out;
}
/** Lossless bounded ER7 structural parser. One MSH message with CR segment terminators; no message-group schema, patient matching, value coercion or ACK is inferred.
 * @throws Hl7V2Error with a fixed, data-free message and typed code. No input or patient data is embedded in the error.
 * @returns Frozen structural objects with owned, mutable raw bytes. Version/header fields remain source strings; this is not message-profile conformance validation.
 */
export function parseHl7V2(
  input: Uint8Array,
  options: Hl7ParseOptions = {},
): Hl7Message {
  const max = bound(options.maxMessageBytes ?? 1048576, 16, 16777216),
    maxSegments = bound(options.maxSegments ?? 4096, 1, 16384),
    maxFields = bound(options.maxFields ?? 65536, 12, 1048576),
    perSegment = bound(options.maxFieldsPerSegment ?? 1024, 12, 4096),
    encoding = options.encoding ?? "ascii";
  hl7Bytes(input, max);
  if (!["ascii", "utf-8", "iso-8859-1"].includes(encoding))
    throw new Hl7V2Error("input");
  if (encoding === "ascii" && input.some((v) => v > 127))
    throw new Hl7V2Error("unsupported");
  let text: string;
  try {
    if (encoding === "iso-8859-1") {
      const chunks: string[] = [];
      for (let i = 0; i < input.length; i += 8192)
        chunks.push(String.fromCharCode(...input.subarray(i, i + 8192)));
      text = chunks.join("");
    } else
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        input,
      );
  } catch {
    throw new Hl7V2Error("format");
  }
  if (
    !text.startsWith("MSH") ||
    text.length < 9 ||
    !text.endsWith("\r") ||
    /[\x00-\x0c\x0e-\x1f\x7f]/.test(text)
  )
    throw new Hl7V2Error("format");
  const field = text[3],
    headerEnd = text.indexOf("\r"),
    encodingEnd = text.indexOf(field, 4);
  if (encodingEnd < 0 || encodingEnd > headerEnd)
    throw new Hl7V2Error("format");
  const chars = text.slice(4, encodingEnd);
  if (
    ![4, 5].includes(chars.length) ||
    [...(field + chars)].some(
      (c) => c.charCodeAt(0) < 33 || c.charCodeAt(0) > 126,
    ) ||
    new Set(field + chars).size !== chars.length + 1
  )
    throw new Hl7V2Error("format");
  const delimiters = Object.freeze({
      field,
      component: chars[0],
      repetition: chars[1],
      escape: chars[2],
      subcomponent: chars[3],
      truncation: chars[4] ?? null,
    }),
    segments: Hl7Segment[] = [];
  let start = 0,
    total = 0;
  while (start < text.length) {
    if (segments.length >= maxSegments) throw new Hl7V2Error("capacity");
    const end = text.indexOf("\r", start);
    if (end < 0) throw new Hl7V2Error("truncated");
    const raw = text.slice(start, end),
      name = raw.slice(0, 3);
    if (
      !/^[A-Z0-9]{3}$/.test(name) ||
      raw[3] !== field ||
      (segments.length && name === "MSH")
    )
      throw new Hl7V2Error("format");
    let fields: string[];
    const limit = Math.min(perSegment, maxFields - total);
    if (limit < 1) throw new Hl7V2Error("capacity");
    if (!segments.length) {
      if (limit < 3) throw new Hl7V2Error("capacity");
      fields = [
        field,
        chars,
        ...split(
          raw.slice(encodingEnd + 1),
          field,
          delimiters.escape,
          limit - 2,
        ),
      ];
    } else fields = split(raw.slice(4), field, delimiters.escape, limit);
    total += fields.length;
    segments.push(Object.freeze({ name, raw, fields: Object.freeze(fields) }));
    start = end + 1;
  }
  const f = segments[0].fields;
  if ([f[8], f[9], f[10], f[11]].some((v) => !v || v === '""'))
    throw new Hl7V2Error("format");
  const version = split(f[11], delimiters.component, delimiters.escape, 64)[0];
  if (!/^2\.\d+(?:\.\d+)?$/.test(version)) throw new Hl7V2Error("unsupported");
  const charset = f[17] ?? "";
  const accepted =
    encoding === "utf-8"
      ? ["UNICODE UTF-8"]
      : encoding === "iso-8859-1"
        ? ["8859/1", "ISO8859_1"]
        : ["ASCII"];
  if (charset && !accepted.includes(charset))
    throw new Hl7V2Error("unsupported");
  return Object.freeze({
    raw: new Uint8Array(input),
    text,
    encoding,
    delimiters,
    segments: Object.freeze(segments),
    header: Object.freeze({
      sendingApplication: f[2] ?? "",
      sendingFacility: f[3] ?? "",
      receivingApplication: f[4] ?? "",
      receivingFacility: f[5] ?? "",
      timestamp: f[6] ?? "",
      messageType: f[8],
      controlId: f[9],
      processingId: f[10],
      version,
      characterSet: charset,
      acceptAckType: f[14] ?? "",
      applicationAckType: f[15] ?? "",
    }),
  });
}
export type Hl7FieldValue =
  | { readonly presence: "absent"; readonly raw: undefined }
  | { readonly presence: "empty" | "null" | "value"; readonly raw: string };
export interface Hl7FieldAddress {
  readonly segment: string;
  readonly occurrence?: number;
  readonly field: number;
  readonly repetition?: number;
  readonly component?: number;
  readonly subcomponent?: number;
}
/** Explicit zero-based segment occurrence/repetition and one-based field/component/subcomponent. No escape/value/numeric/date normalization.
 * A component/subcomponent selects repetition 0 by default; a subcomponent selects component 1 by default. With no nested address, the entire field is returned.
 * Read MSH-1/2 directly as literal field values; do not split the encoding-character declaration into components. Nested splits are bounded to 1024 entries per level.
 * Missing, empty, explicit null (two quote characters), and populated values remain distinct.
 */
export function hl7Field(
  message: Hl7Message,
  address: Hl7FieldAddress,
): Hl7FieldValue {
  if (!/^[A-Z0-9]{3}$/.test(address.segment)) throw new Hl7V2Error("input");
  const occurrence = bound(address.occurrence ?? 0, 0, 16383),
    field = bound(address.field, 1, 4096);
  let segment: Hl7Segment | undefined,
    seen = 0;
  for (const s of message.segments)
    if (s.name === address.segment && seen++ === occurrence) {
      segment = s;
      break;
    }
  let value = segment?.fields[field - 1];
  const repetition =
      address.repetition ??
      (address.component !== undefined || address.subcomponent !== undefined
        ? 0
        : undefined),
    component =
      address.component ?? (address.subcomponent !== undefined ? 1 : undefined);
  for (const [index, separator, base] of [
    [repetition, message.delimiters.repetition, 0],
    [component, message.delimiters.component, 1],
    [address.subcomponent, message.delimiters.subcomponent, 1],
  ] as const) {
    if (index !== undefined) {
      bound(index, base, 1023 + base);
      if (value !== undefined)
        value = split(value, separator, message.delimiters.escape, 1024)[
          index - base
        ];
    }
  }
  return value === undefined
    ? Object.freeze({ presence: "absent", raw: undefined })
    : Object.freeze({
        presence: value === "" ? "empty" : value === '""' ? "null" : "value",
        raw: value,
      });
}
export type Hl7EscapeToken =
  | { readonly kind: "text"; readonly raw: string }
  | {
      readonly kind: "escape";
      readonly raw: string;
      readonly code: string;
      readonly delimiter: string | undefined;
    };
/** Tokenize without executing formatting/local escapes or silently decoding hex/alternate character sets. Raw reconstruction is exact. */
export function hl7EscapeTokens(
  value: string,
  delimiters: Hl7Delimiters,
): readonly Hl7EscapeToken[] {
  const symbols = delimiters
    ? [
        delimiters.field,
        delimiters.component,
        delimiters.repetition,
        delimiters.escape,
        delimiters.subcomponent,
      ]
    : [];
  if (
    symbols.length !== 5 ||
    symbols.some(
      (v) =>
        typeof v !== "string" ||
        v.length !== 1 ||
        v.charCodeAt(0) < 33 ||
        v.charCodeAt(0) > 126,
    ) ||
    new Set(symbols).size !== 5
  )
    throw new Hl7V2Error("input");
  if (typeof value !== "string" || value.length > 16777216)
    throw new Hl7V2Error("input");
  const out: Hl7EscapeToken[] = [],
    known: Record<string, string> = {
      F: delimiters.field,
      S: delimiters.component,
      R: delimiters.repetition,
      T: delimiters.subcomponent,
      E: delimiters.escape,
    };
  let start = 0;
  const emit = (token: Hl7EscapeToken) => {
    if (out.length >= 65536) throw new Hl7V2Error("capacity");
    out.push(Object.freeze(token));
  };
  while (start < value.length) {
    const open = value.indexOf(delimiters.escape, start);
    if (open < 0) {
      emit({ kind: "text", raw: value.slice(start) });
      break;
    }
    if (open > start) emit({ kind: "text", raw: value.slice(start, open) });
    const end = value.indexOf(delimiters.escape, open + 1);
    if (end < 0) throw new Hl7V2Error("format");
    const code = value.slice(open + 1, end);
    emit({
      kind: "escape",
      raw: value.slice(open, end + 1),
      code,
      delimiter: Object.hasOwn(known, code) ? known[code] : undefined,
    });
    start = end + 1;
  }
  return Object.freeze(out);
}
