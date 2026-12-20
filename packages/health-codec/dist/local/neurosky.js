// src/integrations/neurosky/models.ts
var ThinkGearError = class extends Error {
  constructor(code) {
    super(`ThinkGear ${code}`);
    this.code = code;
    this.name = "ThinkGearError";
  }
  code;
};
var thinkGearBands = Object.freeze(["delta", "theta", "lowAlpha", "highAlpha", "lowBeta", "highBeta", "lowGamma", "midGamma"]);

// src/integrations/neurosky/codec.ts
var thinkGearInteger = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new ThinkGearError("input");
  return n;
};
function thinkGearBytes(bytes, max = 65536) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length > max) throw new ThinkGearError("capacity");
}
var single = { 1: "battery", 2: "poorSignal", 3: "heartRate", 4: "attention", 5: "meditation", 6: "raw8", 7: "rawMarker" };
function decodeThinkGearPacket(input) {
  thinkGearBytes(input, 173);
  if (input.length < 4 || input[0] !== 170 || input[1] !== 170 || input[2] > 169 || input.length !== input[2] + 4) throw new ThinkGearError("format");
  const raw = input.slice(), payload = raw.subarray(3, -1), checksum = raw[raw.length - 1];
  let sum = 0;
  for (const byte of payload) sum += byte;
  if ((~sum & 255) !== checksum) throw new ThinkGearError("checksum");
  const rows = [];
  let offset = 0;
  while (offset < payload.length) {
    let extended = 0;
    while (payload[offset] === 85) {
      extended++;
      offset++;
    }
    if (offset >= payload.length) throw new ThinkGearError("format");
    const code = payload[offset++];
    if (code === 170) throw new ThinkGearError("format");
    const length = code < 128 ? 1 : payload[offset++];
    if (length === void 0 || offset + length > payload.length) throw new ThinkGearError("format");
    const bytes = payload.subarray(offset, offset + length);
    offset += length;
    if (extended) {
      rows.push({ kind: "unknown", extendedCodeLevel: extended, code, bytes });
      continue;
    }
    const base = { extendedCodeLevel: 0, bytes };
    if (Object.hasOwn(single, code)) {
      rows.push({ ...base, code, kind: single[code], value: bytes[0] });
      continue;
    }
    if (code === 128 || code === 134) {
      if (length !== 2) throw new ThinkGearError("format");
      const view = new DataView(bytes.buffer, bytes.byteOffset, 2);
      rows.push(code === 128 ? { ...base, code, kind: "raw16", value: view.getInt16(0, false) } : { ...base, code, kind: "rrInterval", value: view.getUint16(0, false) });
    } else if (code === 129 || code === 131) {
      if (length !== (code === 129 ? 32 : 24)) throw new ThinkGearError("format");
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), values = thinkGearBands.map((_, i) => code === 129 ? view.getFloat32(i * 4, false) : bytes[i * 3] * 65536 + bytes[i * 3 + 1] * 256 + bytes[i * 3 + 2]), value = Object.freeze(Object.fromEntries(thinkGearBands.map((key, i) => [key, values[i]])));
      rows.push({ ...base, code, kind: code === 129 ? "powerFloat" : "powerAsic", value });
    } else rows.push({ kind: "unknown", extendedCodeLevel: 0, code, bytes });
  }
  return { raw, payload, checksum, rows };
}
function createThinkGearDecoder(options = {}) {
  if (options.corruption !== void 0 && !["fail", "resync"].includes(options.corruption)) throw new ThinkGearError("input");
  const maxSync = thinkGearInteger(options.maxSyncBytes ?? 65536, 173, 1048576), scratch = new Uint8Array(173);
  let used = 0, total = 0, validPackets = 0, checksumFailures = 0, headerFailures = 0, payloadFailures = 0, discardedBytes = 0, sinceValid = 0;
  const stats = () => ({ validPackets, checksumFailures, headerFailures, payloadFailures, discardedBytes, pendingBytes: used });
  return Object.freeze({
    stats,
    reset() {
      used = 0;
      total = 0;
      sinceValid = 0;
    },
    feed(input, onPacket) {
      thinkGearBytes(input);
      if (typeof onPacket !== "function") throw new ThinkGearError("input");
      for (let i = 0; i < input.length; i++) {
        const byte = input[i];
        if (++sinceValid > maxSync) throw new ThinkGearError("capacity");
        if (used === 0) {
          if (byte === 170) scratch[used++] = byte;
          else discardedBytes++;
          continue;
        }
        if (used === 1) {
          if (byte === 170) scratch[used++] = byte;
          else {
            discardedBytes += 2;
            used = 0;
          }
          continue;
        }
        if (used === 2) {
          if (byte === 170) {
            discardedBytes++;
            continue;
          }
          if (byte > 169) {
            headerFailures++;
            discardedBytes += 3;
            used = 0;
            if (options.corruption !== "resync") throw new ThinkGearError("format");
            continue;
          }
          scratch[used++] = byte;
          total = byte + 4;
          continue;
        }
        scratch[used++] = byte;
        if (used !== total) continue;
        let packet;
        try {
          packet = decodeThinkGearPacket(scratch.subarray(0, total));
        } catch (e) {
          used = 0;
          discardedBytes += total;
          if (e instanceof ThinkGearError && e.code === "checksum") checksumFailures++;
          else payloadFailures++;
          if (options.corruption !== "resync") throw e;
          continue;
        }
        used = 0;
        sinceValid = 0;
        validPackets++;
        if (onPacket(packet) === false) return i + 1;
      }
      return input.length;
    }
  });
}

// src/integrations/neurosky/commands.ts
function encodeThinkGearCommand(hardware, command) {
  if (!hardware || !command || !["tgam", "tgem"].includes(hardware.family) || !["1.6", "1.7"].includes(hardware.firmware) || hardware.family === "tgam" && hardware.firmware !== "1.7" || command.firmware !== hardware.firmware || hardware.family === "tgam" && command.page !== "mode") throw new ThinkGearError("input");
  const bit = (v) => {
    if (typeof v !== "boolean") throw new ThinkGearError("input");
    return Number(v);
  }, resolution = (v) => {
    if (v !== 8 && v !== 10) throw new ThinkGearError("input");
    return v === 10 ? 2 : 0;
  };
  if (command.firmware === "1.6") {
    if (command.page === "mode") {
      if (![9600, 57600].includes(command.baudRate)) throw new ThinkGearError("input");
      return { byte: bit(command.attention) | bit(command.meditation) << 1 | bit(command.raw) << 2 | (command.baudRate === 57600 ? 8 : 0), baudRate: command.baudRate };
    }
    if (command.page === "measurements") return { byte: 16 | bit(command.powers) | resolution(command.resolution) };
    if (command.page === "test") return { byte: 240 | bit(command.enabled) };
  } else {
    if (command.page === "mode") {
      const modes = ["normal9600", "normal1200", "raw57600", "fft57600"], index = modes.indexOf(command.mode);
      if (index < 0) throw new ThinkGearError("input");
      return { byte: index, baudRate: [9600, 1200, 57600, 57600][index] };
    }
    if (command.page === "raw") return { byte: 16 | bit(command.enabled) | resolution(command.resolution) | bit(command.marker) << 2 };
    if (command.page === "measurements") return { byte: 32 | bit(command.poorSignal) | bit(command.integerPowers) << 1 | bit(command.floatPowers) << 2 | bit(command.battery) << 3 };
    if (command.page === "esense") return { byte: 48 | bit(command.attention) | bit(command.meditation) << 1 };
    if (command.page === "baud") {
      const rates = ["unchanged", 1200, 9600, 57600], index = rates.indexOf(command.baudRate);
      if (index < 0) throw new ThinkGearError("input");
      return { byte: 96 | index, ...index ? { baudRate: rates[index] } : {} };
    }
  }
  throw new ThinkGearError("input");
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/neurosky/port-session.ts
import { BytePortError } from "./ports.js";
var leases = /* @__PURE__ */ new WeakSet();
var normalize = (e) => e instanceof ThinkGearError ? e : e instanceof BytePortError ? new ThinkGearError(e.code) : new ThinkGearError("transport");
async function openThinkGearPort(input, partial = () => 0, recording = () => false) {
  const options = { ...input }, source = createSource(options.source), timeout = thinkGearInteger(options.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = thinkGearInteger(options.closeTimeoutMs ?? 2e3, 1, 3e4);
  if (typeof options.openPort !== "function" || options.sampleRateHz !== void 0 && (!Number.isFinite(options.sampleRateHz) || options.sampleRateHz <= 0 || options.sampleRateHz > 16384)) throw new ThinkGearError("input");
  let port, closed = false, busy = false, closing, pending = new Uint8Array(0), offset = 0, receipt = 0, terminal;
  const life = new AbortController(), cancels = /* @__PURE__ */ new Set();
  const check = () => {
    if (closed || options.signal?.aborted) throw terminal ?? new ThinkGearError(options.signal?.aborted ? "aborted" : "closed");
  };
  function bound(fn, ms = timeout, cleanup = false) {
    return new Promise((resolve, reject) => {
      if (!cleanup) {
        try {
          check();
        } catch (e) {
          reject(e);
          return;
        }
      }
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        error ? reject(error) : resolve(value);
      }, cancel = (e) => finish(e), timer = setTimeout(() => {
        const e = new ThinkGearError("deadline");
        finish(e);
        if (!cleanup) {
          terminal = e;
          void close();
        }
      }, ms);
      if (!cleanup) cancels.add(cancel);
      Promise.resolve().then(() => {
        if (!cleanup) check();
        return fn();
      }).then((value) => finish(void 0, value), (e) => finish(normalize(e)));
    });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    const partialBytes = pending.length - offset + partial(), recordingMayContinue = recording();
    for (const cancel of [...cancels]) cancel(terminal ?? new ThinkGearError("closed"));
    life.abort();
    closing = (async () => {
      let forced = !port, portClosed = false;
      if (port) {
        try {
          const result = await bound(() => port.close(), closeTimeout, true);
          portClosed = port.closed;
          forced = result.forced || !portClosed;
          if (!forced) leases.delete(port);
        } catch {
          forced = true;
          portClosed = port.closed;
        }
      }
      pending = new Uint8Array(0);
      offset = 0;
      return { forced, portClosed, partialBytes, nativeAcquisitionStopped: false, recordingMayContinue };
    })();
    return closing;
  }
  const aborted = () => {
    terminal = new ThinkGearError("aborted");
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await bound(async () => {
      check();
      const candidate = await options.openPort(life.signal);
      if (!candidate || candidate.closed || leases.has(candidate) || typeof candidate.read !== "function" || typeof candidate.write !== "function" || typeof candidate.close !== "function") throw new ThinkGearError("ownership");
      leases.add(candidate);
      if (closed) {
        try {
          const r = await candidate.close();
          if (!r.forced && candidate.closed) leases.delete(candidate);
        } catch {
        }
        throw new ThinkGearError("closed");
      }
      port = candidate;
      await candidate.ready;
      check();
    });
  } catch (e) {
    await close();
    throw normalize(e);
  }
  return Object.freeze({
    source,
    check,
    close,
    get closed() {
      return closed;
    },
    get port() {
      return port;
    },
    async run(fn) {
      check();
      if (busy) throw new ThinkGearError("busy");
      busy = true;
      try {
        return await bound(fn);
      } catch (e) {
        const error = normalize(e);
        terminal = error;
        await close();
        throw error;
      } finally {
        busy = false;
      }
    },
    async write(bytes) {
      check();
      thinkGearBytes(bytes);
      if (!bytes.length) throw new ThinkGearError("input");
      await port.write(bytes);
      check();
    },
    async take(consume) {
      for (; ; ) {
        check();
        if (offset === pending.length) {
          const part = await port.read();
          check();
          thinkGearBytes(part.bytes);
          if (!part.bytes.length || !Number.isFinite(part.receivedTimeMs)) throw new ThinkGearError("format");
          pending = part.bytes.slice();
          offset = 0;
          receipt = part.receivedTimeMs;
        }
        const result = consume(pending.subarray(offset), receipt);
        if (!Number.isSafeInteger(result.consumed) || result.consumed < 1 || result.consumed > pending.length - offset) throw new ThinkGearError("format");
        offset += result.consumed;
        if (result.value !== void 0) return result.value;
      }
    }
  });
}

// src/integrations/neurosky/serial.ts
async function connectThinkGearSerial(input) {
  const options = { ...input, hardware: input.hardware ? { ...input.hardware } : void 0 }, decoder = createThinkGearDecoder({ corruption: options.corruption }), target = thinkGearInteger(options.batchSamples ?? 32, 1, 2048), maxBytes = thinkGearInteger(options.maxBatchBytes ?? 65536, 173, 1048576);
  const session = await openThinkGearPort(options, () => decoder.stats().pendingBytes);
  let sequence = 0, index = 0, generation = 0, validSinceCommand = false;
  return Object.freeze({
    get closed() {
      return session.closed;
    },
    close: session.close,
    stats: decoder.stats,
    read: () => session.run(async () => {
      const packets = [], raw16 = [], raw8 = [];
      let bytes = 0, receivedTimeMs = 0;
      while (packets.length < 128 && raw16.length + raw8.length < target) {
        const part = await session.take((chunk, receipt) => {
          let value;
          const consumed = decoder.feed(chunk, (packet) => {
            value = { packet, receipt };
            return false;
          });
          return { consumed, value };
        });
        const p = part.packet;
        validSinceCommand = true;
        bytes += p.raw.length;
        if (bytes > maxBytes) throw new ThinkGearError("capacity");
        packets.push(p);
        receivedTimeMs = part.receipt;
        for (const row of p.rows) {
          if (row.kind === "raw16") raw16.push(row.value);
          if (row.kind === "raw8") raw8.push(row.value);
        }
        if (p.rows.some((r) => r.kind !== "raw16" && r.kind !== "raw8") || !p.rows.length) break;
      }
      const batch = { protocol: "thinkgear-serial", source: session.source, sequence: sequence++, receivedTimeMs, packets, raw16: Int16Array.from(raw16), raw8: Uint8Array.from(raw8), sampleRateHz: options.sampleRateHz, firstReceivedRaw16Index: index, configurationGeneration: generation, diagnostics: decoder.stats(), clock: "received-order-no-device-clock", lossDetection: "checksum-and-framing-only-no-sample-counter" };
      index += raw16.length;
      return batch;
    }),
    configure: async (command) => {
      session.check();
      if (!options.hardware || !validSinceCommand) throw new ThinkGearError("unsupported");
      const encoded = encodeThinkGearCommand(options.hardware, command);
      const result = await session.run(async () => {
        await session.write(Uint8Array.of(encoded.byte));
        validSinceCommand = false;
        generation++;
        return { sent: true, acknowledged: false, requiresReopen: encoded.baudRate !== void 0, ...encoded.baudRate !== void 0 ? { baudRate: encoded.baudRate } : {} };
      });
      if (result.requiresReopen) await session.close();
      return result;
    }
  });
}

// src/integrations/neurosky/json.ts
function validateThinkGearJson(value) {
  let nodes = 0;
  const seen = /* @__PURE__ */ new Set();
  const visit = (v, depth) => {
    if (++nodes > 65536 || depth > 24) throw new ThinkGearError("capacity");
    if (v === null || typeof v === "boolean" || typeof v === "string") return;
    if (typeof v === "number") {
      if (!Number.isFinite(v) || Number.isInteger(v) && !Number.isSafeInteger(v)) throw new ThinkGearError("format");
      return;
    }
    if (!v || typeof v !== "object" || seen.has(v)) throw new ThinkGearError("format");
    seen.add(v);
    const descriptors = Object.getOwnPropertyDescriptors(v);
    if (Array.isArray(v)) {
      if (v.length > 16384) throw new ThinkGearError("capacity");
      for (let i = 0; i < v.length; i++) {
        const d = descriptors[String(i)];
        if (!d || !("value" in d)) throw new ThinkGearError("format");
        visit(d.value, depth + 1);
      }
    } else {
      if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null || Object.keys(descriptors).length > 4096) throw new ThinkGearError("format");
      for (const [key, d] of Object.entries(descriptors)) {
        if (["__proto__", "constructor", "prototype"].includes(key) || !("value" in d)) throw new ThinkGearError("format");
        if (d.value !== void 0) visit(d.value, depth + 1);
      }
    }
    seen.delete(v);
  };
  visit(value, 0);
}
function decodeThinkGearJson(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ThinkGearError("format");
  }
  return validateThinkGearMessage(value);
}
function validateThinkGearMessage(value) {
  validateThinkGearJson(value);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ThinkGearError("format");
  const native = value, numeric = (v) => {
    if (typeof v !== "number" || !Number.isFinite(v)) throw new ThinkGearError("format");
  }, object = (v) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) throw new ThinkGearError("format");
  };
  for (const key of ["rawEeg", "poorSignalLevel", "blinkStrength", "mentalEffort", "familiarity", "timeStamp", "sessionId"]) if (native[key] !== void 0) numeric(native[key]);
  for (const key of ["rawEegMulti", "eegPower", "eSense"]) if (native[key] !== void 0) {
    object(native[key]);
    const fields = key === "rawEegMulti" ? ["ch1", "ch2", "ch3", "ch4", "ch5", "ch6", "ch7", "ch8"] : key === "eSense" ? ["attention", "meditation"] : ["delta", "theta", "lowAlpha", "highAlpha", "lowBeta", "highBeta", "lowGamma", "highGamma"];
    for (const field of fields) if (native[key][field] !== void 0) numeric(native[key][field]);
  }
  if (native.isAuthorized !== void 0 && typeof native.isAuthorized !== "boolean" || native.status !== void 0 && typeof native.status !== "string" || native.filePath !== void 0 && typeof native.filePath !== "string") throw new ThinkGearError("format");
  const id = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0, user = (v) => {
    object(v);
    const u = v;
    if (typeof u.userName !== "string" || !id(u.userId)) throw new ThinkGearError("format");
  };
  if (native.availableSessionIds !== void 0 && native.availableSessionIds !== null) {
    if (!Array.isArray(native.availableSessionIds)) throw new ThinkGearError("format");
    for (const row of native.availableSessionIds) {
      object(row);
      if (!id(row.sessionId)) throw new ThinkGearError("format");
      numeric(row.timeStamp);
    }
  }
  if (native.appNames !== void 0 && native.appNames !== null && (!Array.isArray(native.appNames) || native.appNames.some((s) => typeof s !== "string"))) throw new ThinkGearError("format");
  if (native.users !== void 0) {
    if (!Array.isArray(native.users)) throw new ThinkGearError("format");
    for (const row of native.users) user(row);
  }
  for (const key of ["setUserSuccess", "deleteUserSuccess"]) if (native[key] !== void 0) user(native[key]);
  if (native.data !== void 0) {
    if (!Array.isArray(native.data)) throw new ThinkGearError("format");
    for (const row of native.data) validateThinkGearMessage(row);
  }
  return native;
}
function createThinkGearJsonDecoder(options = {}) {
  const max = thinkGearInteger(options.maxMessageBytes ?? 65536, 256, 16777216);
  let scratch = new Uint8Array(Math.min(1024, max)), used = 0, frames = 0, framingWhitespaceBytes = 0;
  const utf8 = new TextDecoder("utf-8", { fatal: true });
  return Object.freeze({
    stats: () => ({ pendingBytes: used, frames, framingWhitespaceBytes }),
    feed(input, onFrame) {
      thinkGearBytes(input);
      for (let i = 0; i < input.length; i++) {
        const byte = input[i];
        if (!used && (byte === 13 || byte === 10)) {
          framingWhitespaceBytes++;
          continue;
        }
        if (byte === 13) {
          const raw = new Uint8Array(used + 1);
          raw.set(scratch.subarray(0, used));
          raw[used] = 13;
          let text;
          try {
            text = utf8.decode(scratch.subarray(0, used));
          } catch {
            throw new ThinkGearError("format");
          }
          used = 0;
          const native = decodeThinkGearJson(text);
          frames++;
          if (onFrame({ native, text, raw }) === false) return i + 1;
          continue;
        }
        if (used >= max) throw new ThinkGearError("capacity");
        if (used === scratch.length) {
          const next = new Uint8Array(Math.min(max, scratch.length * 2));
          next.set(scratch);
          scratch = next;
        }
        scratch[used++] = byte;
      }
      return input.length;
    }
  });
}

// src/integrations/neurosky/connector.ts
async function connectThinkGearConnector(input) {
  const options = { ...input, authorization: { ...input.authorization } }, auth = options.authorization;
  if (typeof auth.appName !== "string" || !auth.appName.trim() || auth.appName.length > 255 || auth.mode !== void 0 && !["required", "legacy-no-auth"].includes(auth.mode) || auth.mode !== "legacy-no-auth" && (!("appKey" in auth) || typeof auth.appKey !== "string" || !/^[a-f0-9]{40}$/i.test(auth.appKey)) || options.enableRawOutput !== void 0 && typeof options.enableRawOutput !== "boolean" || options.format !== void 0 && !["Json", "EventListener"].includes(options.format)) throw new ThinkGearError("input");
  const decoder = createThinkGearJsonDecoder(options), target = thinkGearInteger(options.batchSamples ?? 32, 1, 2048), maxBytes = thinkGearInteger(options.maxBatchBytes ?? 1048576, 256, 16777216), maxInterleaved = thinkGearInteger(options.maxInterleavedMessages ?? 64, 1, 4096), encoder = new TextEncoder();
  let recording = false, format = options.format ?? "Json", sequence = 0, index = 0;
  const session = await openThinkGearPort(options, () => decoder.stats().pendingBytes, () => recording);
  const next = async () => {
    const part = await session.take((bytes, receipt) => {
      let value;
      const consumed = decoder.feed(bytes, (frame) => {
        value = { frame, receipt };
        return false;
      });
      return { consumed, value };
    });
    if (part.frame.native.rawEeg !== void 0 || part.frame.native.rawEegMulti !== void 0) index++;
    return part;
  };
  const write = async (value) => {
    validateThinkGearJson(value);
    const bytes = encoder.encode(JSON.stringify(value) + "\r");
    if (bytes.length > 65536) throw new ThinkGearError("capacity");
    await session.write(bytes);
  };
  const object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const number = (v) => typeof v === "number" && Number.isFinite(v), id = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
  const user = (v) => object(v) && typeof v.userName === "string" && id(v.userId);
  const checked = (frame) => {
    if (frame.native.isAuthorized === false) throw new ThinkGearError("approval");
    return frame;
  };
  try {
    await session.run(async () => {
      if (auth.mode !== "legacy-no-auth") {
        await write({ appName: auth.appName, appKey: auth.appKey });
        const first = checked((await next()).frame);
        if (first.native.isAuthorized !== true) throw new ThinkGearError("format");
      }
      await write({ enableRawOutput: options.enableRawOutput ?? false, format });
    });
  } catch (e) {
    await session.close();
    throw e;
  }
  return Object.freeze({
    get closed() {
      return session.closed;
    },
    get format() {
      return format;
    },
    authorizationMode: auth.mode ?? "required",
    close: session.close,
    stats: () => ({ ...decoder.stats(), recordingMayContinue: recording }),
    read: () => session.run(async () => {
      const messages = [];
      const firstReceivedRawIndex = index;
      let bytes = 0, count = 0, receivedTimeMs = 0;
      while (messages.length < 128 && count < target) {
        const part = await next(), frame = checked(part.frame), n = frame.native;
        bytes += frame.raw.length;
        if (bytes > maxBytes) throw new ThinkGearError("capacity");
        messages.push(frame);
        receivedTimeMs = part.receipt;
        const raw = n.rawEeg !== void 0 || n.rawEegMulti !== void 0;
        if (raw) count++;
        if (!raw || Object.keys(n).some((k) => !["rawEeg", "rawEegMulti"].includes(k))) break;
      }
      const result = { protocol: "thinkgear-connector", source: session.source, sequence: sequence++, receivedTimeMs, authorizationMode: auth.mode ?? "required", messages, sampleRateHz: options.sampleRateHz, firstReceivedRawIndex, clock: "received-order-no-device-clock", lossDetection: "no-native-sample-counter" };
      return result;
    }),
    async call(method, params) {
      validateThinkGearJson(params);
      if (!object(params)) throw new ThinkGearError("input");
      const p = JSON.parse(JSON.stringify(params));
      let command, match, expected = [];
      const applicationName = auth.appName;
      if (method === "configure") {
        if (!["Json", "EventListener"].includes(p.format) || p.enableRawOutput !== void 0 && typeof p.enableRawOutput !== "boolean" || recording) throw new ThinkGearError("input");
        expected = ["format", "enableRawOutput"];
        command = { format: p.format, enableRawOutput: p.enableRawOutput };
      } else if (method === "startRecording") {
        if (recording) throw new ThinkGearError("busy");
        const record = p.record;
        if (!object(record) || Object.keys(record).some((k) => !["rawEeg", "poorSignalLevel", "eSense", "eegPower", "blinkStrength"].includes(k) || typeof record[k] !== "boolean")) throw new ThinkGearError("input");
        expected = ["record"];
        command = { startRecording: record, applicationName };
      } else if (method === "stopRecording" || method === "cancelRecording") {
        if (!recording) throw new ThinkGearError("ownership");
        command = method === "stopRecording" ? { stopRecording: applicationName } : { cancelRecording: applicationName };
        match = (v) => v.status === (method === "stopRecording" ? "recordingStopped" : "canceled");
      } else if (method === "recordEvent") {
        if (!recording) throw new ThinkGearError("ownership");
        const data = p.eventData;
        if (!["question", "generic"].includes(p.eventType) || !object(data) || p.time !== void 0 && !number(p.time)) throw new ThinkGearError("input");
        if (p.eventType === "question" && (["question", "answer", "userAnswer"].some((k) => typeof data[k] !== "string") || typeof data.result !== "boolean")) throw new ThinkGearError("input");
        expected = ["eventType", "eventData", "time"];
        command = { eventType: p.eventType, eventData: data, time: p.time, applicationName };
      } else if (method === "getSessionIds") {
        command = { getSessionIds: applicationName };
        match = (v) => Object.hasOwn(v, "availableSessionIds");
      } else if (method === "getSession") {
        if (format !== "EventListener") throw new ThinkGearError("unsupported");
        if (!id(p.sessionId)) throw new ThinkGearError("input");
        expected = ["sessionId"];
        command = { getSessionId: p.sessionId, applicationName };
        match = (v) => v.sessionId === p.sessionId && Object.hasOwn(v, "data");
      } else if (method === "getApplications") {
        command = { getAppNames: null };
        match = (v) => Object.hasOwn(v, "appNames");
      } else if (method === "getUsers") {
        command = { getUsers: applicationName };
        match = (v) => Object.hasOwn(v, "users");
      } else if (method === "setUser" || method === "deleteUser") {
        if (recording) throw new ThinkGearError("busy");
        if (typeof p.userName !== "string" || !p.userName.trim() || p.userName.length > 255 || p.userId !== void 0 && !id(p.userId) || method === "deleteUser" && !id(p.userId)) throw new ThinkGearError("input");
        expected = ["userName", "userId"];
        const value = { userName: p.userName, ...p.userId !== void 0 ? { userId: p.userId } : {} };
        command = method === "setUser" ? { setUser: value } : { deleteUser: value };
        match = (v) => Object.hasOwn(v, method === "setUser" ? "setUserSuccess" : "deleteUserSuccess");
      } else throw new ThinkGearError("unsupported");
      if (Object.keys(p).some((k) => !expected.includes(k))) throw new ThinkGearError("ownership");
      return session.run(async () => {
        if (method === "startRecording") recording = true;
        await write(command);
        if (method === "configure") format = p.format;
        if (!match) return { sent: true, acknowledged: false };
        const interleaved = [];
        let bytes = 0;
        for (; ; ) {
          const frame = checked((await next()).frame), v = frame.native;
          if (!match(v)) {
            bytes += frame.raw.length;
            if (interleaved.length >= maxInterleaved || bytes > maxBytes) throw new ThinkGearError("capacity");
            interleaved.push(frame);
            continue;
          }
          if (method === "stopRecording" && (!id(v.sessionId) || typeof v.filePath !== "string") || method === "getSessionIds" && v.availableSessionIds !== null && (!Array.isArray(v.availableSessionIds) || v.availableSessionIds.some((s) => !object(s) || !id(s.sessionId) || !number(s.timeStamp))) || method === "getApplications" && v.appNames !== null && (!Array.isArray(v.appNames) || v.appNames.some((s) => typeof s !== "string")) || method === "getUsers" && (!Array.isArray(v.users) || v.users.some((u) => !user(u))) || method === "getSession" && (!Array.isArray(v.data) || v.data.some((row) => !object(row)))) throw new ThinkGearError("format");
          if (method === "setUser" || method === "deleteUser") {
            const u = method === "setUser" ? v.setUserSuccess : v.deleteUserSuccess;
            if (!user(u) || u.userName !== p.userName || p.userId !== void 0 && u.userId !== p.userId) throw new ThinkGearError("ownership");
          }
          if (method === "stopRecording" || method === "cancelRecording") recording = false;
          return { acknowledged: true, reply: frame, interleaved };
        }
      });
    }
  });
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
function healthAction(action) {
  return { status: "action-required", action };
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

// src/api/local-utils.ts
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/integrations/neurosky/device.ts
function matches(batch, route) {
  if (route === "all") return true;
  if (batch.protocol === "thinkgear-serial") return batch.packets.some((p) => p.rows.some((r) => route === "raw" ? r.kind === "raw16" || r.kind === "raw8" : route === "power" ? r.kind === "powerFloat" || r.kind === "powerAsic" : route === "heartRate" ? r.kind === "heartRate" : route === "rrInterval" ? r.kind === "rrInterval" : r.kind !== "raw16" && r.kind !== "raw8"));
  return batch.messages.some((m) => route === "raw" ? m.native.rawEeg !== void 0 || m.native.rawEegMulti !== void 0 : route === "power" ? m.native.eegPower !== void 0 : ["poorSignalLevel", "eSense", "eegPower", "blinkStrength", "mentalEffort", "familiarity"].some((k) => m.native[k] !== void 0));
}
function neuroskyDevice(protocol, mapping, options = {}) {
  if (!["serial", "connector"].includes(protocol)) throw new ThinkGearError("input");
  const pinned = { ...options, ...options.source ? { source: { ...options.source } } : {} }, auth = options.authorization, hardware = options.hardware;
  if (auth) Object.assign(pinned, { authorization: { ...auth } });
  if (hardware) Object.assign(pinned, { hardware: { ...hardware } });
  const keys = metricKeys(mapping), routes = Object.fromEntries(keys.map((key) => {
    const route = mapping[key];
    if (!["raw", "telemetry", "power", "all", ...protocol === "serial" ? ["heartRate", "rrInterval"] : []].includes(route)) throw new ThinkGearError("input");
    return [key, { read: (c) => c.read(), select: (b) => matches(b, route) ? b : void 0 }];
  }));
  const base = pullDevice({
    id: `neurosky:${protocol}`,
    transport: protocol === "serial" ? "thinkgear-serial" : "thinkgear-tcp-json",
    routes,
    async connect(input, signal) {
      if (pinned.source && input.source && ["targetUserId", "connectionId", "deviceId", "transport"].some((k) => pinned.source[k] !== input.source[k])) throw new ThinkGearError("ownership");
      const values = { ...input, ...pinned, source: pinned.source ?? input.source, openPort: pinned.openPort ?? input.openPort, signal };
      if (!values.source || typeof values.openPort !== "function") throw new ThinkGearError("input");
      return protocol === "serial" ? connectThinkGearSerial(values) : connectThinkGearConnector(values);
    }
  });
  return Object.freeze({ ...base, async setup(input, context) {
    try {
      return await base.setup(input, context);
    } catch (error) {
      if (error instanceof ThinkGearError && error.code === "approval") return healthAction({ kind: "native-permission", description: "Approve this application in the selected ThinkGear service, then start again." });
      throw error;
    }
  } });
}

// src/integrations/neurosky/signals.ts
function neuroSkyBatchToSignalBlock(batch, options) {
  if (options.allowUnverifiedContinuity !== true || !Number.isFinite(options.startTimeMs) || typeof options.clockId !== "string" || !options.clockId.trim() || !batch.sampleRateHz || !Number.isFinite(batch.sampleRateHz) || batch.sampleRateHz <= 0 || !options.channels.length || new Set(options.channels).size !== options.channels.length) throw new ThinkGearError("input");
  let channels;
  if (batch.protocol === "thinkgear-serial") {
    if (options.channels.length !== 1 || !["raw16", "raw8"].includes(options.channels[0])) throw new ThinkGearError("input");
    if (batch.diagnostics.checksumFailures || batch.diagnostics.headerFailures || batch.diagnostics.payloadFailures) throw new ThinkGearError("clock");
    const values = options.channels[0] === "raw16" ? batch.raw16 : batch.raw8;
    if (!values.length) throw new ThinkGearError("input");
    channels = [{ key: options.channels[0], unit: "counts", values: Float64Array.from(values) }];
  } else {
    if (options.channels.some((c) => !["rawEeg", "ch1", "ch2", "ch3", "ch4", "ch5", "ch6", "ch7", "ch8"].includes(c))) throw new ThinkGearError("input");
    const rows = batch.messages.map((m) => m.native).filter((n) => n.rawEeg !== void 0 || n.rawEegMulti !== void 0);
    if (!rows.length) throw new ThinkGearError("input");
    channels = options.channels.map((key) => {
      const values = Float64Array.from(rows.map((n) => {
        const v = key === "rawEeg" ? n.rawEeg : n.rawEegMulti?.[key];
        if (typeof v !== "number" || !Number.isFinite(v)) throw new ThinkGearError("format");
        return v;
      }));
      return { key, unit: "counts", values };
    });
  }
  return { source: batch.source, sequence: batch.sequence, streamId: `${batch.protocol}:${options.channels.join(",")}`, sampleRateHz: batch.sampleRateHz, startTimeMs: options.startTimeMs, clockId: options.clockId, channels };
}
export {
  ThinkGearError,
  connectThinkGearConnector,
  connectThinkGearSerial,
  createThinkGearDecoder,
  createThinkGearJsonDecoder,
  decodeThinkGearJson,
  decodeThinkGearPacket,
  encodeThinkGearCommand,
  neuroSkyBatchToSignalBlock,
  neuroskyDevice,
  thinkGearBands,
  thinkGearBytes,
  thinkGearInteger,
  validateThinkGearJson,
  validateThinkGearMessage
};
