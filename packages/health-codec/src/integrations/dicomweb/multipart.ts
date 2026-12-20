import { boundedInteger, FhirError } from "../fhir/http.js";
export interface DicomMultipartOptions {
  /** Default 64 MiB per complete part, maximum 1 GiB. A single owned part is yielded at a time. */
  readonly maxPartBytes?: number;
  /** Default 256 MiB total wire body, maximum 1 TiB. */
  readonly maxBytes?: number;
  /** Default 1024 parts, maximum 100000. */
  readonly maxParts?: number;
  /** Default 16 KiB per header block, maximum 64 KiB. */
  readonly maxHeaderBytes?: number;
  /** Default 1 MiB per source chunk, maximum 16 MiB. */
  readonly maxChunkBytes?: number;
  /** Default 1024 bytes each for preamble and epilogue, maximum 64 KiB. */
  readonly maxEnvelopeBytes?: number;
}
export interface DicomMultipartPart {
  readonly index: number;
  /** Owned exact binary payload, excluding MIME delimiters and their CRLF. Never transcoded or interpreted as pixels. */
  readonly body: Uint8Array;
  /** Lowercase header names; original header octets remain available separately. Duplicates and folded headers are rejected. */
  readonly headers: Readonly<Record<string, string>>;
  readonly rawHeaderBytes: Uint8Array;
}
export interface DicomMediaType {
  readonly type: string;
  readonly parameters: Readonly<Record<string, string>>;
}
/** Bounded MIME token/quoted-string parser; rejects duplicate parameters, CR/LF injection and malformed quotes. */
export function dicomMediaType(value: string): DicomMediaType {
  if (
    typeof value !== "string" ||
    value.length > 4096 ||
    /[\x00-\x1f\x7f]/.test(value)
  )
    throw new FhirError("protocol");
  const token = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/,
    parts: string[] = [];
  let start = 0,
    quote = false,
    escape = false;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (quote && c === "\\") {
      escape = true;
      continue;
    }
    if (c === '"') quote = !quote;
    else if (c === ";" && !quote) {
      parts.push(value.slice(start, i));
      start = i + 1;
    }
  }
  if (quote || escape) throw new FhirError("protocol");
  parts.push(value.slice(start));
  const type = parts.shift()!.trim().toLowerCase(),
    components = type.split("/");
  if (components.length !== 2 || components.some((c) => !token.test(c)))
    throw new FhirError("protocol");
  const parameters: Record<string, string> = Object.create(null);
  if (parts.length > 32) throw new FhirError("capacity");
  for (const part of parts) {
    const eq = part.indexOf("="),
      key = part.slice(0, eq).trim().toLowerCase();
    let v = part.slice(eq + 1).trim();
    if (eq < 1 || !token.test(key) || Object.hasOwn(parameters, key))
      throw new FhirError("protocol");
    if (v.startsWith('"')) {
      if (!v.endsWith('"') || v.length < 2) throw new FhirError("protocol");
      const inside = v.slice(1, -1);
      if (/(?:^|[^\\])(?:\\\\)*"/.test(inside)) throw new FhirError("protocol");
      v = inside.replace(/\\(.)/g, "$1");
    } else if (!token.test(v)) throw new FhirError("protocol");
    parameters[key] = v;
  }
  return Object.freeze({ type, parameters: Object.freeze(parameters) });
}
export function dicomMultipartLimits(options: DicomMultipartOptions = {}) {
  return {
    maxPart: boundedInteger(options.maxPartBytes ?? 67108864, 1, 1073741824),
    maxTotal: boundedInteger(options.maxBytes ?? 268435456, 1, 1099511627776),
    maxParts: boundedInteger(options.maxParts ?? 1024, 1, 100000),
    maxHeader: boundedInteger(options.maxHeaderBytes ?? 16384, 16, 65536),
    maxChunk: boundedInteger(options.maxChunkBytes ?? 1048576, 1, 16777216),
    envelope: boundedInteger(options.maxEnvelopeBytes ?? 1024, 0, 65536),
  };
}
function pattern(s: string) {
  const bytes = new TextEncoder().encode(s),
    failure = new Uint32Array(bytes.length);
  for (let i = 1, j = 0; i < bytes.length; i++) {
    while (j && bytes[i] !== bytes[j]) j = failure[j - 1];
    if (bytes[i] === bytes[j]) j++;
    failure[i] = j;
  }
  return { bytes, failure, matched: 0 };
}
function scan(p: ReturnType<typeof pattern>, byte: number) {
  while (p.matched && byte !== p.bytes[p.matched])
    p.matched = p.failure[p.matched - 1];
  if (byte === p.bytes[p.matched]) p.matched++;
  return p.matched === p.bytes.length;
}
/** Incremental binary-safe multipart/related reader. KMP boundary matching scans each byte once; false boundary prefixes remain payload. No MIME transfer decoding, nested MIME or content-location navigation. */
export async function* readDicomMultipart(
  source: AsyncIterable<Uint8Array>,
  contentType: string,
  options: DicomMultipartOptions = {},
): AsyncGenerator<DicomMultipartPart, void, unknown> {
  const media = dicomMediaType(contentType),
    boundary = media.parameters.boundary;
  if (
    media.type !== "multipart/related" ||
    !boundary ||
    boundary.length > 70 ||
    !/^[0-9A-Za-z'()+_,\-./:=? ]+$/.test(boundary) ||
    boundary.endsWith(" ")
  )
    throw new FhirError("protocol");
  const { maxPart, maxTotal, maxParts, maxHeader, maxChunk, envelope } =
      dicomMultipartLimits(options),
    next = pattern("\r\n--" + boundary + "\r\n"),
    last = pattern("\r\n--" + boundary + "--\r\n"),
    eofMarker = new TextEncoder().encode("\r\n--" + boundary + "--");
  if (!source || typeof source[Symbol.asyncIterator] !== "function")
    throw new FhirError("input");
  let state: "preamble" | "headers" | "body" | "end" = "preamble",
    buffer = new Uint8Array(4096),
    length = 0,
    total = 0,
    index = 0,
    preambleBytes = 0,
    epilogue = 0,
    empty = 0,
    headers: Readonly<Record<string, string>> = Object.freeze({}),
    rawHeaderBytes = new Uint8Array();
  const append = (byte: number, limit: number) => {
    if (length >= limit) throw new FhirError("capacity");
    if (length === buffer.length) {
      const grown = new Uint8Array(
        Math.min(limit, Math.max(1, buffer.length * 2)),
      );
      grown.set(buffer);
      buffer = grown;
    }
    buffer[length++] = byte;
  };
  const part = (size: number): DicomMultipartPart => {
    if (size > maxPart) throw new FhirError("capacity");
    if (++index > maxParts) throw new FhirError("capacity");
    const body = new Uint8Array(buffer.subarray(0, size));
    length = 0;
    return Object.freeze({ index, body, headers, rawHeaderBytes });
  };
  const parseHeaders = () => {
    rawHeaderBytes = new Uint8Array(buffer.subarray(0, length));
    for (const b of rawHeaderBytes)
      if (b !== 9 && b !== 13 && b !== 10 && (b < 32 || b > 126))
        throw new FhirError("protocol");
    const text = new TextDecoder()
        .decode(rawHeaderBytes)
        .replace(/\r\n\r\n$/, "")
        .replace(/^\r\n$/, ""),
      record: Record<string, string> = Object.create(null),
      lines = text ? text.split("\r\n") : [];
    if (lines.length > 64) throw new FhirError("capacity");
    for (const line of lines) {
      const colon = line.indexOf(":"),
        key = line.slice(0, colon).toLowerCase();
      if (
        colon < 1 ||
        !/^[!#$%&'*+.^_`|~0-9a-z-]+$/.test(key) ||
        Object.hasOwn(record, key)
      )
        throw new FhirError("protocol");
      const value = line.slice(colon + 1).trim();
      if (/[\r\n]/.test(value)) throw new FhirError("protocol");
      record[key] = value;
    }
    if (
      record["content-transfer-encoding"] &&
      !["binary", "8bit"].includes(
        record["content-transfer-encoding"].toLowerCase(),
      )
    )
      throw new FhirError("unsupported");
    headers = Object.freeze(record);
    length = 0;
    next.matched = last.matched = 0;
  };
  for await (const chunk of source) {
    if (
      !(chunk instanceof Uint8Array) ||
      !(chunk.buffer instanceof ArrayBuffer)
    )
      throw new FhirError("input");
    if (!chunk.length) {
      if (++empty > 1024) throw new FhirError("capacity");
      continue;
    }
    empty = 0;
    if (chunk.length > maxChunk || total + chunk.length > maxTotal)
      throw new FhirError("capacity");
    total += chunk.length;
    for (const byte of chunk) {
      if (state === "end") {
        if (++epilogue > envelope) throw new FhirError("capacity");
        continue;
      }
      if (state === "preamble") {
        append(byte, envelope + boundary.length + 8);
        if (length >= 2 && buffer[length - 2] === 13 && byte === 10) {
          const line = new TextDecoder().decode(buffer.subarray(0, length - 2));
          if (line === "--" + boundary) {
            length = 0;
            state = "headers";
          } else if (line === "--" + boundary + "--") {
            length = 0;
            state = "end";
          } else {
            preambleBytes += length;
            if (preambleBytes > envelope) throw new FhirError("capacity");
            length = 0;
          }
        }
        continue;
      }
      if (state === "headers") {
        append(byte, maxHeader);
        if (
          (length === 2 && buffer[0] === 13 && byte === 10) ||
          (length >= 4 &&
            buffer[length - 4] === 13 &&
            buffer[length - 3] === 10 &&
            buffer[length - 2] === 13 &&
            byte === 10)
        ) {
          parseHeaders();
          state = "body";
        }
        continue;
      }
      append(byte, maxPart + last.bytes.length);
      const found = scan(next, byte)
        ? "next"
        : scan(last, byte)
          ? "last"
          : null;
      if (found) {
        const payload = part(
          length - (found === "next" ? next.bytes.length : last.bytes.length),
        );
        state = found === "next" ? "headers" : "end";
        yield payload;
      }
    }
  }
  if (
    state === "body" &&
    length >= eofMarker.length &&
    eofMarker.every((b, i) => buffer[length - eofMarker.length + i] === b)
  ) {
    yield part(length - eofMarker.length);
    return;
  }
  if (
    state === "preamble" &&
    new TextDecoder().decode(buffer.subarray(0, length)) ===
      "--" + boundary + "--"
  )
    return;
  if (state !== "end") throw new FhirError("protocol");
}
