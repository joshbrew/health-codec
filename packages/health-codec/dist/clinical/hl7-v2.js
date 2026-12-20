// src/integrations/hl7-v2/codec.ts
var Hl7V2Error = class extends Error {
  constructor(code) {
    super(`HL7 v2 ${code}`);
    this.code = code;
    this.name = "Hl7V2Error";
  }
  code;
};
var bound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new Hl7V2Error("input");
  return n;
};
function encodeHl7Text(text, encoding) {
  if (encoding === "utf-8") return new TextEncoder().encode(text);
  const bytes = new Uint8Array(text.length), max = encoding === "ascii" ? 127 : 255;
  for (let i = 0; i < text.length; i++) {
    const value = text.charCodeAt(i);
    if (value > max) throw new Hl7V2Error("unsupported");
    bytes[i] = value;
  }
  return bytes;
}
function hl7Bytes(bytes, max) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new Hl7V2Error("input");
  if (bytes.length > max) throw new Hl7V2Error("capacity");
  return bytes;
}
function split(value, separator, escape, max) {
  const out = [];
  let start = 0, escaped = false;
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
function parseHl7V2(input, options = {}) {
  const max = bound(options.maxMessageBytes ?? 1048576, 16, 16777216), maxSegments = bound(options.maxSegments ?? 4096, 1, 16384), maxFields = bound(options.maxFields ?? 65536, 12, 1048576), perSegment = bound(options.maxFieldsPerSegment ?? 1024, 12, 4096), encoding = options.encoding ?? "ascii";
  hl7Bytes(input, max);
  if (!["ascii", "utf-8", "iso-8859-1"].includes(encoding))
    throw new Hl7V2Error("input");
  if (encoding === "ascii" && input.some((v) => v > 127))
    throw new Hl7V2Error("unsupported");
  let text;
  try {
    if (encoding === "iso-8859-1") {
      const chunks = [];
      for (let i = 0; i < input.length; i += 8192)
        chunks.push(String.fromCharCode(...input.subarray(i, i + 8192)));
      text = chunks.join("");
    } else
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        input
      );
  } catch {
    throw new Hl7V2Error("format");
  }
  if (!text.startsWith("MSH") || text.length < 9 || !text.endsWith("\r") || /[\x00-\x0c\x0e-\x1f\x7f]/.test(text))
    throw new Hl7V2Error("format");
  const field = text[3], headerEnd = text.indexOf("\r"), encodingEnd = text.indexOf(field, 4);
  if (encodingEnd < 0 || encodingEnd > headerEnd)
    throw new Hl7V2Error("format");
  const chars = text.slice(4, encodingEnd);
  if (![4, 5].includes(chars.length) || [...field + chars].some(
    (c) => c.charCodeAt(0) < 33 || c.charCodeAt(0) > 126
  ) || new Set(field + chars).size !== chars.length + 1)
    throw new Hl7V2Error("format");
  const delimiters = Object.freeze({
    field,
    component: chars[0],
    repetition: chars[1],
    escape: chars[2],
    subcomponent: chars[3],
    truncation: chars[4] ?? null
  }), segments = [];
  let start = 0, total = 0;
  while (start < text.length) {
    if (segments.length >= maxSegments) throw new Hl7V2Error("capacity");
    const end = text.indexOf("\r", start);
    if (end < 0) throw new Hl7V2Error("truncated");
    const raw = text.slice(start, end), name = raw.slice(0, 3);
    if (!/^[A-Z0-9]{3}$/.test(name) || raw[3] !== field || segments.length && name === "MSH")
      throw new Hl7V2Error("format");
    let fields;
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
          limit - 2
        )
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
  const accepted = encoding === "utf-8" ? ["UNICODE UTF-8"] : encoding === "iso-8859-1" ? ["8859/1", "ISO8859_1"] : ["ASCII"];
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
      applicationAckType: f[15] ?? ""
    })
  });
}
function hl7Field(message, address) {
  if (!/^[A-Z0-9]{3}$/.test(address.segment)) throw new Hl7V2Error("input");
  const occurrence = bound(address.occurrence ?? 0, 0, 16383), field = bound(address.field, 1, 4096);
  let segment, seen = 0;
  for (const s of message.segments)
    if (s.name === address.segment && seen++ === occurrence) {
      segment = s;
      break;
    }
  let value = segment?.fields[field - 1];
  const repetition = address.repetition ?? (address.component !== void 0 || address.subcomponent !== void 0 ? 0 : void 0), component = address.component ?? (address.subcomponent !== void 0 ? 1 : void 0);
  for (const [index, separator, base] of [
    [repetition, message.delimiters.repetition, 0],
    [component, message.delimiters.component, 1],
    [address.subcomponent, message.delimiters.subcomponent, 1]
  ]) {
    if (index !== void 0) {
      bound(index, base, 1023 + base);
      if (value !== void 0)
        value = split(value, separator, message.delimiters.escape, 1024)[index - base];
    }
  }
  return value === void 0 ? Object.freeze({ presence: "absent", raw: void 0 }) : Object.freeze({
    presence: value === "" ? "empty" : value === '""' ? "null" : "value",
    raw: value
  });
}
function hl7EscapeTokens(value, delimiters) {
  const symbols = delimiters ? [
    delimiters.field,
    delimiters.component,
    delimiters.repetition,
    delimiters.escape,
    delimiters.subcomponent
  ] : [];
  if (symbols.length !== 5 || symbols.some(
    (v) => typeof v !== "string" || v.length !== 1 || v.charCodeAt(0) < 33 || v.charCodeAt(0) > 126
  ) || new Set(symbols).size !== 5)
    throw new Hl7V2Error("input");
  if (typeof value !== "string" || value.length > 16777216)
    throw new Hl7V2Error("input");
  const out = [], known = {
    F: delimiters.field,
    S: delimiters.component,
    R: delimiters.repetition,
    T: delimiters.subcomponent,
    E: delimiters.escape
  };
  let start = 0;
  const emit = (token) => {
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
      delimiter: Object.hasOwn(known, code) ? known[code] : void 0
    });
    start = end + 1;
  }
  return Object.freeze(out);
}

// src/integrations/hl7-v2/mllp.ts
var bound2 = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new Hl7V2Error("input");
  return n;
};
function createMllpDecoder(options = {}) {
  const max = bound2(options.maxMessageBytes ?? 1048576, 1, 16777216), chunkMax = bound2(options.maxChunkBytes ?? 65536, 1, 1048576), frameMax = bound2(options.maxFramesPerChunk ?? 64, 1, 4096);
  let buffer = new Uint8Array(Math.min(4096, max)), length = 0, state = 0, failed = false;
  const error = (code, frames) => {
    failed = true;
    length = 0;
    state = 0;
    return Object.freeze({
      status: "error",
      error: code,
      frames: Object.freeze(frames),
      pendingBytes: 0
    });
  };
  return Object.freeze({
    /** Complete frames before a later malformed block are returned even in an error batch. Process/persist them, then handle status/error explicitly; no ACK is ever sent. */
    push(input) {
      const frames = [];
      if (failed) return error("failed", frames);
      try {
        hl7Bytes(input, chunkMax);
        for (const byte of input) {
          if (state === 0) {
            if (byte !== 11) return error("format", frames);
            state = 1;
            continue;
          }
          if (state === 2) {
            if (byte !== 13) return error("format", frames);
            if (frames.length >= frameMax) return error("capacity", frames);
            const raw = new Uint8Array(length + 3);
            raw[0] = 11;
            raw.set(buffer.subarray(0, length), 1);
            raw[length + 1] = 28;
            raw[length + 2] = 13;
            frames.push(
              Object.freeze({ raw, payload: raw.subarray(1, length + 1) })
            );
            length = 0;
            state = 0;
            continue;
          }
          if (byte === 11) return error("format", frames);
          if (byte === 28) {
            if (!length) return error("format", frames);
            state = 2;
            continue;
          }
          if (length >= max) return error("capacity", frames);
          if (length === buffer.length) {
            const next = new Uint8Array(
              Math.min(max, Math.max(1, buffer.length * 2))
            );
            next.set(buffer);
            buffer = next;
          }
          buffer[length++] = byte;
        }
        return Object.freeze({
          status: "ok",
          frames: Object.freeze(frames),
          pendingBytes: length + (state === 0 ? 0 : state === 1 ? 1 : 2)
        });
      } catch (cause) {
        return error(
          cause instanceof Hl7V2Error ? cause.code : "input",
          frames
        );
      }
    },
    finish() {
      return failed ? error("failed", []) : state !== 0 ? error("truncated", []) : Object.freeze({
        status: "ok",
        frames: Object.freeze([]),
        pendingBytes: 0
      });
    },
    reset() {
      length = 0;
      state = 0;
      failed = false;
    },
    stats() {
      return Object.freeze({
        pendingBytes: length + (state === 0 ? 0 : state === 1 ? 1 : 2),
        capacityBytes: buffer.length,
        failed
      });
    }
  });
}
function encodeMllp(payload, maxMessageBytes = 1048576) {
  const max = bound2(maxMessageBytes, 1, 16777216);
  hl7Bytes(payload, max);
  if (!payload.length || payload.some((b) => b === 11 || b === 28))
    throw new Hl7V2Error("format");
  const raw = new Uint8Array(payload.length + 3);
  raw[0] = 11;
  raw.set(payload, 1);
  raw[raw.length - 2] = 28;
  raw[raw.length - 1] = 13;
  return raw;
}

// src/integrations/hl7-v2/ack.ts
var codes = ["AA", "AE", "AR", "CA", "CE", "CR"];
function condition(value) {
  if (value === "" || value === '""') return null;
  if (!["AL", "NE", "ER", "SU"].includes(value))
    throw new Hl7V2Error("unsupported");
  return value;
}
function hl7AckPolicy(message) {
  const accept = condition(message.header.acceptAckType), application = condition(message.header.applicationAckType);
  if (accept === null && application === null)
    return Object.freeze({ mode: "original", accept: "NE", application: "AL" });
  if (accept === null || application === null)
    throw new Hl7V2Error("unsupported");
  return Object.freeze({ mode: "enhanced", accept, application });
}
function hl7AckRequired(message, code) {
  if (!codes.includes(code)) throw new Hl7V2Error("input");
  const policy = hl7AckPolicy(message), stage = code.startsWith("C") ? "accept" : "application";
  if (stage === "accept" && policy.mode === "original")
    throw new Hl7V2Error("unsupported");
  const when = policy[stage], success = code === "AA" || code === "CA";
  return when === "AL" || when === "SU" && success || when === "ER" && !success;
}
function ackType(message) {
  return hl7Field(message, { segment: "MSH", field: 9, component: 1 }).raw;
}
function buildHl7Ack(original, options) {
  if (!["2.5.1", "2.6"].includes(original.header.version) || ackType(original) === "ACK")
    throw new Hl7V2Error("unsupported");
  const decision = options?.decision, code = decision?.code;
  if (!code || !codes.includes(code) || code === "CA" && (!("responsibility" in decision) || decision.responsibility !== "durably-accepted") || code === "AA" && (!("responsibility" in decision) || decision.responsibility !== "application-accepted"))
    throw new Hl7V2Error("input");
  if (!hl7AckRequired(original, code)) throw new Hl7V2Error("unsupported");
  const { controlId, timestamp } = options;
  if (typeof controlId !== "string" || !/^[A-Za-z0-9._:-]{1,20}$/.test(controlId) || controlId === original.header.controlId || typeof timestamp !== "string" || !/^\d{14}(?:\.\d{1,4})?[+-](?:0\d|1[0-4])[0-5]\d$/.test(timestamp))
    throw new Hl7V2Error("input");
  const d = original.delimiters, f = d.field, c = d.component, trigger = hl7Field(original, {
    segment: "MSH",
    field: 9,
    component: 2
  }).raw;
  if (!trigger || !/^[A-Z0-9]{3}$/.test(trigger) || original.header.controlId.length > 20)
    throw new Hl7V2Error("unsupported");
  if ([controlId, timestamp].some(
    (v) => [f, c, d.repetition, d.escape, d.subcomponent, d.truncation].some(
      (s) => s !== null && v.includes(s)
    )
  ))
    throw new Hl7V2Error("input");
  const h = original.header, encoding = original.segments[0].fields[1];
  const errors = options.errorSegments ?? [];
  if (!Array.isArray(errors) || errors.length > 16 || errors.some(
    (s) => typeof s !== "string" || s.length > 8192 || !s.startsWith(`ERR${f}`) || /[\r\n]/.test(s)
  ))
    throw new Hl7V2Error("input");
  const text = [
    "MSH",
    encoding,
    h.receivingApplication,
    h.receivingFacility,
    h.sendingApplication,
    h.sendingFacility,
    timestamp,
    "",
    `ACK${c}${trigger}${c}ACK`,
    controlId,
    h.processingId,
    original.segments[0].fields[11],
    "",
    "",
    "",
    "",
    "",
    h.characterSet
  ].join(f) + "\r" + ["MSA", code, h.controlId].join(f) + "\r" + errors.map((s) => s + "\r").join("");
  return parseAckOutput(text, original);
}
function parseAckOutput(text, original) {
  return parseHl7V2(encodeHl7Text(text, original.encoding), {
    encoding: original.encoding
  });
}
function readHl7Ack(message) {
  const msa = message.segments.filter((s) => s.name === "MSA");
  if (ackType(message) !== "ACK" || msa.length !== 1 || !codes.includes(msa[0].fields[0]) || !msa[0].fields[1] || msa[0].fields[1] === '""')
    throw new Hl7V2Error("format");
  const code = msa[0].fields[0];
  return Object.freeze({
    code,
    stage: code.startsWith("C") ? "accept" : "application",
    successful: code === "AA" || code === "CA",
    controlId: msa[0].fields[1],
    msa: msa[0],
    errors: Object.freeze(message.segments.filter((s) => s.name === "ERR")),
    message
  });
}
function matchHl7Ack(original, message) {
  const ack = readHl7Ack(message), a = message.header, o = original.header;
  if (ack.controlId !== o.controlId || a.controlId === o.controlId || a.version !== o.version || a.processingId !== o.processingId || a.sendingApplication !== o.receivingApplication || a.sendingFacility !== o.receivingFacility || a.receivingApplication !== o.sendingApplication || a.receivingFacility !== o.sendingFacility || hl7Field(message, { segment: "MSH", field: 9, component: 2 }).raw !== hl7Field(original, { segment: "MSH", field: 9, component: 2 }).raw)
    throw new Hl7V2Error("format");
  if (!hl7AckRequired(original, ack.code)) throw new Hl7V2Error("unsupported");
  return ack;
}
export {
  Hl7V2Error,
  buildHl7Ack,
  createMllpDecoder,
  encodeMllp,
  hl7AckPolicy,
  hl7AckRequired,
  hl7EscapeTokens,
  hl7Field,
  matchHl7Ack,
  parseHl7V2,
  readHl7Ack
};
