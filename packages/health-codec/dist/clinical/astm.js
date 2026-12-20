// src/integrations/astm/types.ts
var AstmError = class extends Error {
  constructor(code) {
    super(`ASTM ${code}`);
    this.code = code;
    this.name = "AstmError";
  }
  code;
};

// src/integrations/astm/codec.ts
var astmControls = Object.freeze({
  STX: 2,
  ETX: 3,
  EOT: 4,
  ENQ: 5,
  ACK: 6,
  LF: 10,
  CR: 13,
  NAK: 21,
  ETB: 23
});
function astmInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new AstmError("input");
  return n;
}
function astmBytes(bytes, max = 1048576) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length > max)
    throw new AstmError("input");
}
var restricted = /* @__PURE__ */ new Set([
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  10,
  16,
  17,
  18,
  19,
  20,
  21,
  22,
  23
]);
var hex = (n) => n >= 48 && n <= 57 ? n - 48 : n >= 65 && n <= 70 ? n - 55 : n >= 97 && n <= 102 ? n - 87 : -1;
function encodeAstmFrame(sequence, text, ending = "final", maxFrameTextBytes = 240) {
  astmInteger(sequence, 0, 7);
  astmInteger(maxFrameTextBytes, 1, 64e3);
  astmBytes(text, maxFrameTextBytes);
  if (!text.length || !["intermediate", "final"].includes(ending) || text.some((n) => restricted.has(n)))
    throw new AstmError("format");
  const raw = new Uint8Array(text.length + 7);
  raw[0] = 2;
  raw[1] = 48 + sequence;
  raw.set(text, 2);
  raw[text.length + 2] = ending === "final" ? 3 : 23;
  let sum = 0;
  for (let i = 1; i < raw.length - 4; i++) sum = sum + raw[i] & 255;
  const digits = sum.toString(16).toUpperCase().padStart(2, "0");
  raw[raw.length - 4] = digits.charCodeAt(0);
  raw[raw.length - 3] = digits.charCodeAt(1);
  raw[raw.length - 2] = 13;
  raw[raw.length - 1] = 10;
  return raw;
}
function decodeAstmFrame(input, maxFrameTextBytes = 240) {
  astmInteger(maxFrameTextBytes, 1, 64e3);
  astmBytes(input, maxFrameTextBytes + 7);
  const n = input.length;
  if (n < 8 || input[0] !== 2 || input[1] < 48 || input[1] > 55 || ![3, 23].includes(input[n - 5]) || input[n - 2] !== 13 || input[n - 1] !== 10)
    throw new AstmError("format");
  if (input.subarray(2, n - 5).some((v) => restricted.has(v)))
    throw new AstmError("format");
  const high = hex(input[n - 4]), low = hex(input[n - 3]);
  if (high < 0 || low < 0) throw new AstmError("format");
  let sum = 0;
  for (let i = 1; i < n - 4; i++) sum = sum + input[i] & 255;
  if (sum !== high * 16 + low) throw new AstmError("checksum");
  const raw = input.slice();
  return {
    kind: "frame",
    sequence: raw[1] - 48,
    ending: raw[n - 5] === 3 ? "final" : "intermediate",
    checksum: sum,
    raw,
    text: raw.subarray(2, n - 5)
  };
}
var names = /* @__PURE__ */ new Map([
  [5, "enquiry"],
  [6, "acknowledgement"],
  [21, "negative-acknowledgement"],
  [4, "end-of-transmission"]
]);
function createAstmWireDecoder(options = {}) {
  const max = astmInteger(options.maxFrameTextBytes ?? 240, 1, 64e3);
  let buffer = new Uint8Array(max + 7), used = 0, trailer = 0, feeding = false, terminal, receivedBytes = 0, frames = 0, invalidFrames = 0, controls = 0;
  return Object.freeze({
    stats: () => ({
      receivedBytes,
      frames,
      invalidFrames,
      controls,
      pendingBytes: used,
      /** Allocated framing storage;zero after close. Not total report/native heap. */
      capacityBytes: buffer.byteLength
    }),
    close() {
      terminal = new AstmError("closed");
      buffer.fill(0);
      buffer = new Uint8Array(0);
      used = 0;
      trailer = 0;
    },
    feed(input, emit) {
      astmBytes(input);
      if (typeof emit !== "function") throw new AstmError("input");
      if (terminal) throw terminal;
      if (feeding) throw new AstmError("busy");
      feeding = true;
      try {
        for (let i = 0; i < input.length; i++) {
          const byte = input[i];
          if (used && byte === 2 && trailer === 0) {
            const raw = buffer.slice(0, used);
            used = 1;
            buffer[0] = 2;
            receivedBytes++;
            invalidFrames++;
            if (emit({ kind: "invalid", code: "format", raw }) === false)
              return i + 1;
            continue;
          }
          receivedBytes++;
          if (!used) {
            if (byte === 2) {
              buffer[used++] = byte;
              continue;
            }
            const name = names.get(byte);
            if (name) {
              controls++;
              if (emit({ kind: "control", name, raw: Uint8Array.of(byte) }) === false)
                return i + 1;
            } else {
              invalidFrames++;
              if (emit({
                kind: "invalid",
                code: "format",
                raw: Uint8Array.of(byte)
              }) === false)
                return i + 1;
            }
            continue;
          }
          if (used >= buffer.length) {
            terminal = new AstmError("capacity");
            throw terminal;
          }
          buffer[used++] = byte;
          if (trailer) {
            if (--trailer) continue;
            const raw = buffer.slice(0, used);
            used = 0;
            let event;
            try {
              event = decodeAstmFrame(raw, max);
              frames++;
            } catch (e) {
              invalidFrames++;
              event = {
                kind: "invalid",
                code: e instanceof AstmError && e.code === "checksum" ? "checksum" : "format",
                raw
              };
            }
            if (emit(event) === false) return i + 1;
          } else if (used > 2 && (byte === 3 || byte === 23)) trailer = 4;
          else if (used > max + 2) {
            terminal = new AstmError("capacity");
            throw terminal;
          }
        }
        return input.length;
      } finally {
        feeding = false;
      }
    }
  });
}
function createAstmReceiver() {
  let active = false, closed = false, expectedSequence = 1, previous, sessions = 0, released = 0, acceptedFrames = 0, duplicateFrames = 0, rejectedFrames = 0;
  const stats = () => ({
    active,
    expectedSequence,
    sessions,
    released,
    acceptedFrames,
    duplicateFrames,
    rejectedFrames
  });
  return Object.freeze({
    stats,
    close() {
      closed = true;
      active = false;
      previous?.fill(0);
      previous = void 0;
    },
    receive(event, options = {}) {
      if (closed) throw new AstmError("closed");
      if (!event || !["frame", "control", "invalid"].includes(event.kind) || options.allowSession !== void 0 && typeof options.allowSession !== "boolean")
        throw new AstmError("input");
      astmBytes(event.raw, 64007);
      if (event.kind === "control" && (event.raw.length !== 1 || names.get(event.raw[0]) !== event.name) || event.kind === "invalid" && !["format", "checksum"].includes(event.code))
        throw new AstmError("input");
      if (event.kind === "control") {
        if (event.name === "enquiry") {
          if (active || options.allowSession === false)
            return { kind: "deny", reply: Uint8Array.of(21) };
          active = true;
          expectedSequence = 1;
          previous = void 0;
          sessions++;
          return { kind: "grant", reply: Uint8Array.of(6) };
        }
        if (event.name === "end-of-transmission") {
          active = false;
          expectedSequence = 1;
          previous = void 0;
          released++;
          return { kind: "release", reply: void 0 };
        }
        return { kind: "ignore", reply: void 0 };
      }
      if (!active) return { kind: "ignore", reply: void 0 };
      if (event.kind === "invalid") {
        rejectedFrames++;
        return { kind: "reject", reply: Uint8Array.of(21) };
      }
      const frame = decodeAstmFrame(event.raw, 64e3);
      if (frame.sequence !== expectedSequence) {
        if (previous && previous.length === frame.raw.length && previous.every((v, i) => v === frame.raw[i])) {
          duplicateFrames++;
          return { kind: "duplicate", reply: Uint8Array.of(6) };
        }
        rejectedFrames++;
        return { kind: "reject", reply: Uint8Array.of(21) };
      }
      previous = frame.raw.slice();
      expectedSequence = (frame.sequence + 1) % 8;
      acceptedFrames++;
      return { kind: "accept", reply: Uint8Array.of(6), frame };
    }
  });
}

// src/integrations/astm/application.ts
var defaults = Object.freeze({
  field: "|",
  repeat: "\\",
  component: "^",
  escape: "&"
});
function astmByteText(input) {
  astmBytes(input, 16 * 1024 ** 2);
  let text = "";
  for (let i = 0; i < input.length; i += 8192)
    text += String.fromCharCode(...input.subarray(i, i + 8192));
  return text;
}
function astmTextBytes(text) {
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
function delimiters(d) {
  const values = [d.field, d.repeat, d.component, d.escape];
  if (values.some(
    (v) => typeof v !== "string" || v.length !== 1 || v.charCodeAt(0) < 33 || v.charCodeAt(0) > 126
  ) || new Set(values).size !== 4)
    throw new AstmError("format");
  return Object.freeze({ ...d });
}
function split(text, delimiter, escape, max) {
  const parts = [];
  let start = 0, escaped = false;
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
function astmField(record, number) {
  astmInteger(number, 1, 4096);
  const raw = record.fields[number - 1];
  return {
    raw,
    state: raw === void 0 ? "absent" : raw === "" ? "empty" : raw === '""' ? "delete" : "value",
    repetitions: raw === void 0 ? [] : number === 2 && record.type.toUpperCase() === "H" ? [[raw]] : split(
      raw,
      record.delimiters.repeat,
      record.delimiters.escape,
      4096
    ).map(
      (v) => split(
        v,
        record.delimiters.component,
        record.delimiters.escape,
        4096
      )
    )
  };
}
function decodeAstmEscapes(text, d = defaults, options = {}) {
  delimiters(d);
  if (typeof text !== "string" || text.length > 1048576 || options.oddHex !== void 0 && !["reject", "last-nibble"].includes(options.oddHex) || options.unknown !== void 0 && !["preserve", "reject"].includes(options.unknown))
    throw new AstmError("input");
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== d.escape) {
      out += text[i];
      continue;
    }
    const end = text.indexOf(d.escape, i + 1);
    if (end < 0) throw new AstmError("format");
    const token = text.slice(i + 1, end), map = {
      F: d.field,
      S: d.component,
      R: d.repeat,
      E: d.escape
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
function parseRecord(raw, d, maxFields) {
  const text = astmByteText(raw.subarray(0, -1)), type = text[0] ?? "";
  if (!text.length) return { type: "", text, raw, fields: [], delimiters: d };
  if (text.length > 1 && text[1] !== d.field) throw new AstmError("format");
  const fields = type.toUpperCase() === "H" ? (() => {
    const next = text.indexOf(d.field, 2);
    return next < 0 ? [type, text.slice(2)] : [
      type,
      text.slice(2, next),
      ...split(
        text.slice(next + 1),
        d.field,
        d.escape,
        maxFields - 2
      )
    ];
  })() : split(text, d.field, d.escape, maxFields);
  if (fields.length > maxFields) throw new AstmError("capacity");
  return { type, text, raw, fields, delimiters: d };
}
function createAstmMessageDecoder(options = {}) {
  const maxRecord = astmInteger(options.maxRecordBytes ?? 65536, 8, 1048576), maxMessage = astmInteger(
    options.maxMessageBytes ?? 4 * 1024 ** 2,
    maxRecord,
    16 * 1024 ** 2
  ), maxRecords = astmInteger(options.maxRecords ?? 8192, 2, 65536), maxFields = astmInteger(options.maxFields ?? 256, 14, 4096);
  let buffer = new Uint8Array(maxRecord), used = 0, size = 0, records = [], d = defaults, active = false, feeding = false, terminal, messages = 0, receivedBytes = 0;
  return Object.freeze({
    stats: () => ({
      receivedBytes,
      messages,
      pendingRecordBytes: used,
      pendingMessageBytes: size + used,
      pendingRecords: records.length,
      /** Allocated record scratch storage;zero after close. Not retained report heap. */
      capacityBytes: buffer.byteLength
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
    feed(input, emit) {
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
          if (byte === 0 || byte === 10 || byte < 32 && ![7, 9, 11, 12, 13].includes(byte))
            throw new AstmError("format");
          receivedBytes++;
          buffer[used++] = byte;
          if (byte !== 13) continue;
          const raw = buffer.slice(0, used);
          used = 0;
          const head = String.fromCharCode(raw[0]).toUpperCase();
          if (head === "H") {
            if (active) throw new AstmError("format");
            const text = astmByteText(raw.subarray(0, -1)), field = text[1], end = text.indexOf(field, 2), encoding = end < 0 ? text.slice(2) : text.slice(2, end);
            if (encoding.length !== 3) throw new AstmError("format");
            d = delimiters({
              field,
              repeat: encoding[0],
              component: encoding[1],
              escape: encoding[2]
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
    }
  });
}
function parseAstmMessage(bytes, options = {}) {
  astmBytes(bytes, 16 * 1024 ** 2);
  const decoder = createAstmMessageDecoder(options);
  let result, count = 0;
  for (let offset = 0; offset < bytes.length; offset += 1048576)
    decoder.feed(bytes.subarray(offset, offset + 1048576), (m) => {
      result = m;
      count++;
    });
  decoder.finish();
  if (count !== 1 || !result) throw new AstmError("format");
  return result;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/astm/client.ts
import { BytePortError } from "../local/ports.js";
var leases = /* @__PURE__ */ new WeakSet();
var isPortClosed = (port) => {
  try {
    return port?.closed === true;
  } catch {
    return false;
  }
};
var normalized = (e) => e instanceof AstmError ? e : e instanceof BytePortError ? new AstmError(e.code) : new AstmError("transport");
var copied = (event) => event.kind === "frame" ? decodeAstmFrame(event.raw, 64e3) : { ...event, raw: event.raw.slice() };
async function connectAstmStream(input) {
  const options = { ...input }, source = createSource(options.source), wire = createAstmWireDecoder({
    maxFrameTextBytes: options.maxFrameTextBytes
  }), link = createAstmReceiver();
  const timeout = astmInteger(options.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = astmInteger(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxChunk = astmInteger(options.maxChunkBytes ?? 65536, 8, 1048576), maxRejected = astmInteger(options.maxRejectedEvents ?? 6, 1, 256);
  if (!["receiver", "passive-tap"].includes(options.mode) || typeof options.openPort !== "function" || options.mode === "receiver" && typeof options.acceptFrame !== "function" || options.mode === "passive-tap" && (options.acceptFrame !== void 0 || options.allowSession !== void 0) || options.onProtocol !== void 0 && typeof options.onProtocol !== "function" || options.mode === "receiver" && options.allowSession !== void 0 && typeof options.allowSession !== "function")
    throw new AstmError("input");
  let port, closed = false, busy = false, terminal, closing, pending = new Uint8Array(0), offset = 0, receipt = 0, eventIndex = 0, policyRejections = 0, repliesSent = 0;
  const life = new AbortController(), inFlight = /* @__PURE__ */ new Set(), cancels = /* @__PURE__ */ new Set();
  const check = () => {
    if (closed || options.signal?.aborted)
      throw terminal ?? new AstmError(options.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {
    });
    return p;
  };
  function bound(fn) {
    return new Promise((resolve, reject) => {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
      let done = false;
      const finish = (e, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        e ? reject(e) : resolve(value);
      }, cancel = (e) => finish(e), timer = setTimeout(() => {
        terminal = new AstmError("deadline");
        finish(terminal);
        void close();
      }, timeout);
      cancels.add(cancel);
      Promise.resolve().then(() => {
        check();
        return fn();
      }).then(
        (v) => finish(void 0, v),
        (e) => finish(normalized(e))
      );
    });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    const partialBytes = pending.length - offset + wire.stats().pendingBytes;
    pending = new Uint8Array(0);
    offset = 0;
    wire.close();
    link.close();
    for (const cancel of [...cancels])
      cancel(terminal ?? new AstmError("closed"));
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(
          Object.freeze({
            forced,
            portClosed: isPortClosed(port),
            partialBytes,
            nativeAcquisitionStopped: false
          })
        );
      }, timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const candidate = port;
      Promise.resolve().then(async () => {
        const r = await candidate.close();
        await Promise.allSettled([...inFlight]);
        const forced = r && typeof r === "object" ? Object.getOwnPropertyDescriptor(r, "forced") : void 0;
        const clean = !!forced && "value" in forced && forced.value === false && isPortClosed(candidate);
        if (clean && !done) leases.delete(candidate);
        return clean;
      }).then(
        (clean) => finish(!clean),
        () => finish(true)
      );
    });
    life.abort();
    return closing;
  }
  const aborted = () => {
    terminal = new AstmError("aborted");
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await bound(async () => {
      const candidate = await options.openPort(life.signal);
      if (!candidate || candidate.closed || leases.has(candidate) || typeof candidate.read !== "function" || typeof candidate.close !== "function" || options.mode === "receiver" && typeof candidate.write !== "function" || !candidate.ready || typeof candidate.ready.then !== "function")
        throw new AstmError("ownership");
      leases.add(candidate);
      void Promise.resolve(candidate.ready).catch(() => {
      });
      if (closed) {
        void candidate.close().catch(() => {
        });
        throw terminal ?? new AstmError("closed");
      }
      port = candidate;
      await track(candidate.ready);
      check();
    });
  } catch (e) {
    terminal = normalized(e);
    const closeResult = await close();
    if (Object.isExtensible(terminal) && !Object.hasOwn(terminal, "closeResult"))
      Object.defineProperty(terminal, "closeResult", { value: closeResult });
    throw terminal;
  }
  return Object.freeze({
    api: Object.freeze({
      port: () => {
        if (!port) throw new AstmError("closed");
        return port;
      }
    }),
    get closed() {
      return closed;
    },
    close,
    stats: () => ({
      wire: wire.stats(),
      link: link.stats(),
      policyRejections,
      repliesSent
    }),
    async readFrame() {
      check();
      if (busy) throw new AstmError("busy");
      busy = true;
      const deadline = performance.now() + timeout;
      let count = 0, rejected = 0;
      try {
        return await bound(async () => {
          for (; ; ) {
            check();
            if (performance.now() >= deadline) throw new AstmError("deadline");
            if (++count % 128 === 0) {
              await new Promise((r) => setTimeout(r, 0));
              check();
            }
            if (offset === pending.length) {
              const part = await track(
                Promise.resolve().then(() => {
                  check();
                  return port.read();
                })
              );
              check();
              if (!part || !(part.bytes instanceof Uint8Array) || !(part.bytes.buffer instanceof ArrayBuffer) || !part.bytes.length || part.bytes.length > maxChunk || !Number.isFinite(part.receivedTimeMs))
                throw new AstmError("capacity");
              pending = part.bytes.slice();
              offset = 0;
              receipt = part.receivedTimeMs;
            }
            let event;
            offset += wire.feed(pending.subarray(offset), (value) => {
              event = value;
              return false;
            });
            if (!event) continue;
            const current = event, wireEventIndex = eventIndex++, context = {
              signal: life.signal,
              receivedTimeMs: receipt,
              source
            };
            if (options.onProtocol) {
              await track(
                Promise.resolve().then(
                  () => options.onProtocol(copied(current), context)
                )
              );
              check();
            }
            let action;
            if (options.mode === "receiver" && current.kind === "frame" && link.stats().active && current.sequence === link.stats().expectedSequence) {
              const accepted = await track(
                Promise.resolve().then(
                  () => options.acceptFrame(
                    decodeAstmFrame(current.raw, 64e3),
                    context
                  )
                )
              );
              check();
              if (typeof accepted !== "boolean") throw new AstmError("input");
              if (!accepted) {
                policyRejections++;
                action = link.receive({
                  kind: "invalid",
                  code: "format",
                  raw: current.raw
                });
              } else action = link.receive(current);
            } else {
              const allow = options.mode === "receiver" && current.kind === "control" && current.name === "enquiry" && options.allowSession ? options.allowSession() : true;
              if (typeof allow !== "boolean") throw new AstmError("input");
              action = link.receive(current, { allowSession: allow });
            }
            if (options.mode === "receiver" && action.reply) {
              await track(
                Promise.resolve().then(() => {
                  check();
                  return port.write(action.reply);
                })
              );
              check();
              repliesSent++;
            }
            if (action.kind === "reject" || current.kind === "invalid") {
              if (++rejected >= maxRejected) throw new AstmError("format");
            }
            if (action.frame)
              return {
                source,
                frame: action.frame,
                receivedTimeMs: receipt,
                wireEventIndex
              };
          }
        });
      } catch (e) {
        const error = normalized(e);
        terminal = error;
        await close();
        throw error;
      } finally {
        busy = false;
      }
    }
  });
}

// src/integrations/astm/message-client.ts
function bounded(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new AstmError("input");
  return n;
}
async function connectAstmMessages(input) {
  const options = { ...input }, application = createAstmMessageDecoder(options), maxFrames = bounded(options.maxMessageFrames ?? 4096, 1, 65536), maxNative = bounded(
    options.maxNativeFrameBytes ?? 8 * 1024 ** 2,
    8,
    32 * 1024 ** 2
  ), timeout = bounded(options.timeoutMs ?? 15e3, 1, 3e5);
  const transport = await connectAstmStream(options);
  let active, offset = 0, busy = false, terminal, closing, frames = [], retained = 0;
  const check = () => {
    if (transport.closed || options.signal?.aborted)
      throw terminal ?? new AstmError(options.signal?.aborted ? "aborted" : "closed");
  };
  function close() {
    if (closing) return closing;
    options.signal?.removeEventListener("abort", aborted);
    const applicationPartialBytes = application.stats().pendingMessageBytes + (active ? active.frame.text.length - offset : 0);
    application.close();
    active = void 0;
    frames = [];
    retained = 0;
    closing = Promise.resolve().then(() => transport.close()).then((report) => Object.freeze({ ...report, applicationPartialBytes }));
    return closing;
  }
  const aborted = () => {
    terminal ??= new AstmError("aborted");
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  if (options.signal?.aborted) {
    terminal = new AstmError("aborted");
    const closeResult = await close();
    Object.defineProperty(terminal, "closeResult", { value: closeResult });
    throw terminal;
  }
  return Object.freeze({
    api: transport.api,
    get closed() {
      return transport.closed;
    },
    close,
    stats: () => ({
      transport: transport.stats(),
      application: application.stats()
    }),
    async read() {
      check();
      if (busy) throw new AstmError("busy");
      busy = true;
      const deadline = performance.now() + timeout, timer = setTimeout(() => {
        terminal = new AstmError("deadline");
        void close();
      }, timeout);
      let iterations = 0;
      try {
        for (; ; ) {
          check();
          if (performance.now() >= deadline) throw new AstmError("deadline");
          if (++iterations % 128 === 0) {
            await new Promise((resolve) => setTimeout(resolve, 0));
            check();
          }
          if (!active || offset === active.frame.text.length) {
            active = await transport.readFrame();
            offset = 0;
            check();
          }
          if (frames.at(-1) !== active.frame) {
            retained += active.frame.raw.length;
            frames.push(active.frame);
            if (frames.length > maxFrames || retained > maxNative)
              throw new AstmError("capacity");
          }
          let message;
          offset += application.feed(
            active.frame.text.subarray(offset),
            (value) => {
              message = value;
              return false;
            }
          );
          if (message) {
            const value = message, result = {
              source: active.source,
              message: value,
              rawMessage: value,
              // A frame can retain the next message's suffix. Never expose that
              // private frame storage through a previously delivered report.
              frames: frames.map((frame) => ({
                ...frame,
                raw: Uint8Array.from(frame.raw),
                text: Uint8Array.from(frame.text)
              })),
              receivedTimeMs: active.receivedTimeMs,
              wireEventIndex: active.wireEventIndex,
              diagnostics: transport.stats()
            };
            frames = [];
            retained = 0;
            return result;
          }
        }
      } catch (e) {
        const error = terminal ?? (e instanceof AstmError ? e : new AstmError("transport"));
        terminal = error;
        await close();
        throw error;
      } finally {
        clearTimeout(timer);
        busy = false;
      }
    }
  });
}
export {
  AstmError,
  astmByteText,
  astmControls,
  astmField,
  astmTextBytes,
  connectAstmMessages,
  connectAstmStream,
  createAstmMessageDecoder,
  createAstmReceiver,
  createAstmWireDecoder,
  decodeAstmEscapes,
  decodeAstmFrame,
  encodeAstmFrame,
  parseAstmMessage
};
