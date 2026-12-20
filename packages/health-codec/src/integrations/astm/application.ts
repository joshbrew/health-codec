import {
  AstmError,
  type AstmDelimiters,
  type AstmField,
  type AstmRecord,
  type AstmMessage,
  type AstmApplicationLimits,
} from "./types.js";
import { astmBytes, astmInteger } from "./codec.js";
const defaults = Object.freeze({
  field: "|",
  repeat: "\\",
  component: "^",
  escape: "&",
});
/** One-to-one byte→character mapping, deliberately not TextDecoder('latin1')/Windows1252. */
export function astmByteText(input: Uint8Array): string {
  astmBytes(input, 16 * 1024 ** 2);
  let text = "";
  for (let i = 0; i < input.length; i += 8192)
    text += String.fromCharCode(...input.subarray(i, i + 8192));
  return text;
}
/** Exact single-byte external text; refuses lossy Unicode truncation. */
export function astmTextBytes(text: string): Uint8Array {
  if (typeof text !== "string" || text.length > 16 * 1024 ** 2)
    throw new AstmError("input");
  const b = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const n = text.charCodeAt(i);
    if (n > 255) throw new AstmError("input");
    b[i] = n;
  }
  return b;
}
function delimiters(d: AstmDelimiters): AstmDelimiters {
  const values = [d.field, d.repeat, d.component, d.escape];
  if (
    values.some(
      (v) =>
        typeof v !== "string" ||
        v.length !== 1 ||
        v.charCodeAt(0) < 33 ||
        v.charCodeAt(0) > 126,
    ) ||
    new Set(values).size !== 4
  )
    throw new AstmError("format");
  return Object.freeze({ ...d });
}
function split(
  text: string,
  delimiter: string,
  escape: string,
  max: number,
): string[] {
  const parts: string[] = [];
  let start = 0,
    escaped = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === escape) escaped = !escaped;
    else if (text[i] === delimiter && !escaped) {
      parts.push(text.slice(start, i));
      start = i + 1;
      if (parts.length >= max) throw new AstmError("capacity");
    }
  }
  if (escaped) throw new AstmError("format");
  parts.push(text.slice(start));
  return parts;
}
/** Structural split only. Empty, absent and explicit field deletion remain different; unescape each component separately. */
export function astmField(record: AstmRecord, number: number): AstmField {
  astmInteger(number, 1, 4096);
  const raw = record.fields[number - 1];
  return {
    raw,
    state:
      raw === undefined
        ? "absent"
        : raw === ""
          ? "empty"
          : raw === '""'
            ? "delete"
            : "value",
    repetitions:
      raw === undefined
        ? []
        : number === 2 && record.type.toUpperCase() === "H"
          ? [[raw]]
          : split(
              raw,
              record.delimiters.repeat,
              record.delimiters.escape,
              4096,
            ).map((v) =>
              split(
                v,
                record.delimiters.component,
                record.delimiters.escape,
                4096,
              ),
            ),
  };
}
/** Escape expansion is opt-in. Unknown sequences default to preserve. Atellica's odd final hex nibble is explicit, and no instrument database sanitization is emulated. */
export function decodeAstmEscapes(
  text: string,
  d: AstmDelimiters = defaults,
  options: {
    readonly oddHex?: "reject" | "last-nibble";
    readonly unknown?: "preserve" | "reject";
  } = {},
): string {
  delimiters(d);
  if (
    typeof text !== "string" ||
    text.length > 1048576 ||
    (options.oddHex !== undefined &&
      !["reject", "last-nibble"].includes(options.oddHex)) ||
    (options.unknown !== undefined &&
      !["preserve", "reject"].includes(options.unknown))
  )
    throw new AstmError("input");
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== d.escape) {
      out += text[i];
      continue;
    }
    const end = text.indexOf(d.escape, i + 1);
    if (end < 0) throw new AstmError("format");
    const token = text.slice(i + 1, end),
      map: Record<string, string> = {
        F: d.field,
        S: d.component,
        R: d.repeat,
        E: d.escape,
      };
    if (Object.hasOwn(map, token)) out += map[token];
    else if (/^X[0-9a-fA-F]+$/.test(token)) {
      const digits = token.slice(1);
      if (digits.length % 2 && options.oddHex !== "last-nibble")
        throw new AstmError("format");
      for (let j = 0; j < digits.length; j += 2)
        out += String.fromCharCode(Number.parseInt(digits.slice(j, j + 2), 16));
    } else {
      if (options.unknown === "reject") throw new AstmError("format");
      out += text.slice(i, end + 1);
    }
    i = end;
  }
  return out;
}
function parseRecord(
  raw: Uint8Array,
  d: AstmDelimiters,
  maxFields: number,
): AstmRecord {
  const text = astmByteText(raw.subarray(0, -1)),
    type = text[0] ?? "";
  if (!text.length) return { type: "", text, raw, fields: [], delimiters: d };
  if (text.length > 1 && text[1] !== d.field) throw new AstmError("format");
  const fields =
    type.toUpperCase() === "H"
      ? (() => {
          const next = text.indexOf(d.field, 2);
          return next < 0
            ? [type, text.slice(2)]
            : [
                type,
                text.slice(2, next),
                ...split(
                  text.slice(next + 1),
                  d.field,
                  d.escape,
                  maxFields - 2,
                ),
              ];
        })()
      : split(text, d.field, d.escape, maxFields);
  if (fields.length > maxFields) throw new AstmError("capacity");
  return { type, text, raw, fields, delimiters: d };
}
/** H...L application framing, independently of ETB/ETX/ENQ/EOT. Retains null records and all source delimiters.
 * A callback returning false stops immediately after L's CR; no following message is buffered or prefetched.
 */
export function createAstmMessageDecoder(options: AstmApplicationLimits = {}) {
  const maxRecord = astmInteger(options.maxRecordBytes ?? 65536, 8, 1048576),
    maxMessage = astmInteger(
      options.maxMessageBytes ?? 4 * 1024 ** 2,
      maxRecord,
      16 * 1024 ** 2,
    ),
    maxRecords = astmInteger(options.maxRecords ?? 8192, 2, 65536),
    maxFields = astmInteger(options.maxFields ?? 256, 14, 4096);
  let buffer: Uint8Array = new Uint8Array(maxRecord),
    used = 0,
    size = 0,
    records: AstmRecord[] = [],
    d: AstmDelimiters = defaults,
    active = false,
    feeding = false,
    terminal: AstmError | undefined,
    messages = 0,
    receivedBytes = 0;
  return Object.freeze({
    stats: () => ({
      receivedBytes,
      messages,
      pendingRecordBytes: used,
      pendingMessageBytes: size + used,
      pendingRecords: records.length,
      /** Allocated record scratch storage;zero after close. Not retained report heap. */
      capacityBytes: buffer.byteLength,
    }),
    /** Release incomplete application state; never modifies previously emitted messages. */
    close() {
      terminal = new AstmError("closed");
      records = [];
      size = 0;
      used = 0;
      active = false;
      buffer.fill(0);
      buffer = new Uint8Array(0);
    },
    feed(
      input: Uint8Array,
      emit: (message: AstmMessage) => boolean | void,
    ): number {
      astmBytes(input);
      if (typeof emit !== "function") throw new AstmError("input");
      if (terminal) throw terminal;
      if (feeding) throw new AstmError("busy");
      feeding = true;
      try {
        for (let i = 0; i < input.length; i++) {
          if (used >= maxRecord || size + used >= maxMessage)
            throw new AstmError("capacity");
          const byte = input[i];
          if (
            byte === 0 ||
            byte === 10 ||
            (byte < 32 && ![7, 9, 11, 12, 13].includes(byte))
          )
            throw new AstmError("format");
          receivedBytes++;
          buffer[used++] = byte;
          if (byte !== 13) continue;
          const raw = buffer.slice(0, used);
          used = 0;
          const head = String.fromCharCode(raw[0]).toUpperCase();
          if (head === "H") {
            if (active) throw new AstmError("format");
            const text = astmByteText(raw.subarray(0, -1)),
              field = text[1],
              end = text.indexOf(field, 2),
              encoding = end < 0 ? text.slice(2) : text.slice(2, end);
            if (encoding.length !== 3) throw new AstmError("format");
            d = delimiters({
              field,
              repeat: encoding[0],
              component: encoding[1],
              escape: encoding[2],
            });
            active = true;
          } else if (!active) {
            if (raw.length === 1) continue;
            throw new AstmError("format");
          }
          const record = parseRecord(raw, d, maxFields);
          size += raw.length;
          records.push(record);
          if (records.length > maxRecords) throw new AstmError("capacity");
          if (head === "L") {
            const joined = new Uint8Array(size);
            let p = 0;
            for (const r of records) {
              joined.set(r.raw, p);
              p += r.raw.length;
            }
            const message = { records, delimiters: d, raw: joined };
            records = [];
            size = 0;
            active = false;
            messages++;
            if (emit(message) === false) return i + 1;
          }
        }
        return input.length;
      } catch (e) {
        terminal = e instanceof AstmError ? e : new AstmError("format");
        throw terminal;
      } finally {
        feeding = false;
      }
    },
    /** Explicit EOF check; partial records or H-without-L never silently become a complete report. */
    finish() {
      if (terminal) throw terminal;
      if (used || active || records.length) throw new AstmError("format");
    },
  });
}
/** Parse exactly one complete application message, never a whole link capture. */
export function parseAstmMessage(
  bytes: Uint8Array,
  options: AstmApplicationLimits = {},
): AstmMessage {
  astmBytes(bytes, 16 * 1024 ** 2);
  const decoder = createAstmMessageDecoder(options);
  let result: AstmMessage | undefined,
    count = 0;
  for (let offset = 0; offset < bytes.length; offset += 1048576)
    decoder.feed(bytes.subarray(offset, offset + 1048576), (m) => {
      result = m;
      count++;
    });
  decoder.finish();
  if (count !== 1 || !result) throw new AstmError("format");
  return result;
}
