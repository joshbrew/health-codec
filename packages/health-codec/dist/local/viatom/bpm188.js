// src/local/viatom/bpm188.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";

// src/integrations/viatom/bpm188/codec.ts
import { ViatomError as ViatomError2 } from "../viatom-types.js";

// src/integrations/viatom/codec.ts
import {
  ViatomError
} from "../viatom-types.js";
var viatomBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ViatomError("input");
  return n;
};
function viatomBytes(input, min = 0, max = 65535) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new ViatomError("input");
  if (input.length < min || input.length > max)
    throw new ViatomError("capacity");
  return new Uint8Array(input);
}

// src/integrations/viatom/checkme/calendar.ts
var monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function validCheckmeCalendar(value) {
  if (!value || !Number.isInteger(value.year) || value.year < 1 || value.year > 9999 || !Number.isInteger(value.month) || value.month < 1 || value.month > 12 || !Number.isInteger(value.day) || value.day < 1 || !Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23 || !Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59 || !Number.isInteger(value.second) || value.second < 0 || value.second > 59) return false;
  const leap = value.year % 4 === 0 && (value.year % 100 !== 0 || value.year % 400 === 0);
  return value.day <= (value.month === 2 && leap ? 29 : monthDays[value.month - 1]);
}

// src/integrations/viatom/bpm188/codec.ts
function checksum(raw) {
  let n = 64;
  for (let i = 2; i < raw.length - 1; i++) n ^= raw[i];
  return n;
}
var command = (code) => code === 171 ? 3 : code === 176 ? 4 : code === 177 || code === 179 ? 23 : code === 178 ? 24 : code === 28 ? 26 : code === 60 ? 27 : 25;
function encodeViatomBpm188Request(type) {
  if (![3, 23, 24].includes(type)) throw new ViatomError2("input");
  const raw = type === 23 ? Uint8Array.of(2, 64, 220, 5, 177, 0, 0, 0, 0, 0) : Uint8Array.of(2, 64, 220, 1, type === 3 ? 171 : 178, 0);
  raw[raw.length - 1] = checksum(raw);
  return raw;
}
function createViatomBpm188Decoder() {
  const scratch = new Uint8Array(132);
  let count = 0, needed = 4, failed = false;
  return {
    get bufferedBytes() {
      return count;
    },
    push(input) {
      if (failed) throw new ViatomError2("closed");
      if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
        throw new ViatomError2("input");
      if (input.length > 1048576) throw new ViatomError2("capacity");
      const frames = [];
      try {
        let offset = 0;
        while (offset < input.length) {
          const n = Math.min(needed - count, input.length - offset);
          scratch.set(input.subarray(offset, offset + n), count);
          count += n;
          offset += n;
          if (count < needed) continue;
          if (needed === 4) {
            if (scratch[0] !== 2 || scratch[1] !== 64 || scratch[2] !== 221 || scratch[3] < 1 || scratch[3] > 127)
              throw new ViatomError2("format");
            needed = scratch[3] + 5;
            continue;
          }
          const raw = scratch.slice(0, needed);
          if (checksum(raw) !== raw.at(-1)) throw new ViatomError2("format");
          if (frames.length >= 256) throw new ViatomError2("capacity");
          frames.push({
            family: "bpm188",
            command: command(raw[4]),
            messageCodeRaw: raw[4],
            contentBytes: raw[3],
            payload: raw.slice(5, -1),
            raw
          });
          count = 0;
          needed = 4;
        }
        return frames;
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
}
var snapshot = (b, min) => {
  if (!(b instanceof Uint8Array)) throw new ViatomError2("input");
  if (b.length < min) throw new ViatomError2("format");
  return viatomBytes(b, min, 126);
};
var signed = (n) => n > 127 ? n - 256 : n;
function decodeViatomBpm188Info(input) {
  const raw = snapshot(input, 5), year = 2e3 + raw[2], month = raw[3], day = raw[4];
  return {
    profile: "bpm188-sdk139-info",
    raw,
    mainVersionRaw: raw[0],
    secondVersionRaw: raw[1],
    sdkMainVersion: signed(raw[0]),
    sdkSecondVersion: signed(raw[1]),
    version: `${raw[0]}.${raw[1]}`,
    sdkVersion: `${signed(raw[0])}.${signed(raw[1])}`,
    dateFields: {
      yearByteRaw: raw[2],
      year,
      sdkSignedYear: 2e3 + signed(raw[2]),
      month,
      day,
      valid: validCheckmeCalendar({
        year,
        month,
        day,
        hour: 0,
        minute: 0,
        second: 0
      })
    }
  };
}
function decodeViatomBpm188Record(input) {
  const raw = snapshot(input, 14), d = new DataView(raw.buffer), year = 2e3 + raw[9], month = raw[10], day = raw[11], hour = raw[12], minute = raw[13];
  return {
    raw,
    systolicRaw: d.getUint16(0, false),
    diastolicRaw: d.getUint16(2, false),
    irregularHrFlagRaw: raw[4],
    irregularHr: raw[4] !== 0,
    pulseRate: raw[5],
    deviceUserIdRaw: raw[6],
    storeId: d.getUint16(7, false),
    calendar: {
      yearByteRaw: raw[9],
      year,
      month,
      day,
      hour,
      minute,
      precision: "minute",
      valid: validCheckmeCalendar({
        year,
        month,
        day,
        hour,
        minute,
        second: 0
      })
    },
    clockBasis: "device-civil",
    pressureUnit: "native",
    validity: "not-specified"
  };
}
var states = [
  "time-setting",
  "history",
  "measuring",
  "pressurizing",
  "deflating-pulse-indication",
  "measurement-end",
  "standby"
];
var errors = [
  "sensor-vibration",
  "insufficient-heart-signal",
  "abnormal-result",
  "cuff-loose-or-air-leak",
  "tube-blocked",
  "pressure-fluctuation",
  "pressure-over-limit",
  "calibration-invalid"
];
function decodeViatomBpm188Data(frame) {
  if (!frame || frame.family !== "bpm188") throw new ViatomError2("input");
  viatomBound(frame.messageCodeRaw, 0, 255);
  if (command(frame.messageCodeRaw) !== frame.command)
    throw new ViatomError2("input");
  if (frame.command === 23 || frame.command === 26) {
    const record = decodeViatomBpm188Record(frame.payload);
    return frame.command === 26 ? { kind: "result", record } : {
      kind: "history-record",
      record,
      bankTerminal: frame.messageCodeRaw === 179
    };
  }
  if (frame.command === 24) {
    const raw = snapshot(frame.payload, 1), codeRaw = raw[0];
    return { kind: "state", raw, codeRaw, state: states[codeRaw] ?? null };
  }
  if (frame.command === 27) {
    const raw = snapshot(frame.payload, 6), codeRaw = raw[5];
    return {
      kind: "measurement-error",
      raw,
      codeRaw,
      error: errors[codeRaw - 1] ?? null
    };
  }
  if (frame.command === 25) {
    const raw = snapshot(frame.payload, 1);
    return {
      kind: "pressure",
      pressureRaw: frame.messageCodeRaw * 256 + raw[0],
      unit: "native",
      raw
    };
  }
  throw new ViatomError2("input");
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/bpm188/native.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError4, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError3("capacity");
      slots[(head + size++) % capacity] = value;
    },
    shift() {
      if (!size) return null;
      const value = slots[head];
      slots[head] = void 0;
      head = (head + 1) % capacity;
      size--;
      return value;
    },
    clear() {
      const discarded = size;
      slots.fill(void 0);
      head = 0;
      size = 0;
      return discarded;
    }
  };
}

// src/integrations/viatom/command-session.ts
function createViatomCommandSession(input) {
  const o = {
    ...input,
    protocol: input.protocol ? { ...input.protocol } : viatomGatt.oxy
  };
  if (typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId || o.expectedDeviceId.length > 256 || [o.device, o.openLink].filter(Boolean).length !== 1 || typeof o.initialize !== "function" || o.openLink !== void 0 && typeof o.openLink !== "function" || typeof o.encode !== "function" || typeof o.matches !== "function" || typeof o.validate !== "function" || !o.decoder || typeof o.decoder.push !== "function" || o.onUnsolicited !== void 0 && typeof o.onUnsolicited !== "function")
    throw new ViatomError4("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError4("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError4("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError4 ? e : new ViatomError4("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError4(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError4("transport");
    request?.reject(failure);
    void close();
  };
  async function bounded2(fn, ms = timeout) {
    check();
    let timer, cancelled;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          })
        ),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            failure ??= new ViatomError4("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError4(o.signal?.aborted ? "aborted" : "closed")
          );
          life.signal.addEventListener("abort", cancelled, { once: true });
          if (life.signal.aborted) cancelled();
        })
      ]);
    } finally {
      clearTimeout(timer);
      if (cancelled) life.signal.removeEventListener("abort", cancelled);
    }
  }
  const eraseSensitive = (frame) => {
    if (sensitive.has(frame.command ?? -1)) {
      frame.payload?.fill(0);
      frame.raw?.fill(0);
    }
  };
  function deliver(stamped) {
    check();
    const r = request;
    if (r && stamped.command === r.command) {
      if (!o.matches(stamped, r.sequence)) throw new ViatomError4("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError4("ownership");
  }
  async function drainTransforms() {
    if (transforming || closed) return;
    transforming = true;
    try {
      while (!closed) {
        const slot = transforms.shift();
        if (!slot) break;
        inFlightBytes = slot.bytes;
        try {
          const frame = await bounded2(
            async () => o.transformFrame(slot.frame)
          );
          check();
          deliver(frame);
        } catch (e) {
          eraseSensitive(slot.frame);
          throw e;
        } finally {
          pendingTransformFrames--;
          pendingTransformBytes -= slot.bytes;
          inFlightBytes = 0;
        }
      }
    } catch (e) {
      fail(e);
    } finally {
      transforming = false;
    }
  }
  function receive(bytes, nativeReceiptTimeMs, channel) {
    if (closed) return;
    const receivedTimeMs = nativeReceiptTimeMs ?? Date.now();
    let parsed = [];
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError4("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError4("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError4("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError4("ownership");
    } catch (e) {
      for (const frame of parsed) eraseSensitive(frame);
      fail(e);
    }
  }
  function waitPause() {
    return track(
      new Promise((resolve, reject) => {
        const finish = () => {
          clearTimeout(timer);
          life.signal.removeEventListener("abort", abort2);
          resolve();
        }, abort2 = () => {
          clearTimeout(timer);
          life.signal.removeEventListener("abort", abort2);
          reject(failure ?? new ViatomError4("closed"));
        }, timer = setTimeout(finish, pause);
        life.signal.addEventListener("abort", abort2, { once: true });
        if (life.signal.aborted) abort2();
      })
    );
  }
  async function writePacket(bytes, sensitive2 = false) {
    const width = Math.min(20, link.maxWriteBytes);
    for (let p = 0; p < bytes.length; p += width) {
      check();
      const part = bytes.slice(p, p + width);
      try {
        await track(link.write(part));
      } finally {
        if (sensitive2) part.fill(0);
      }
      if (p + width < bytes.length && pause) await waitPause();
    }
  }
  async function send(command2, body = new Uint8Array()) {
    check();
    if (request) throw new ViatomError4("busy");
    const seq = sequence;
    sequence = (sequence + 1) % 255;
    let bytes;
    try {
      await bounded2(async () => {
        try {
          bytes = await o.encode(command2, seq, body);
          await writePacket(bytes, sensitive.has(command2));
        } finally {
          if (sensitive.has(command2)) bytes?.fill(0);
        }
      });
    } finally {
      if (sensitive.has(command2)) bytes?.fill(0);
    }
    check();
    return { raw: bytes, acknowledgement: "transport-write-only" };
  }
  const exchange = async (command2, body = new Uint8Array(), override) => {
    check();
    if (request) throw new ViatomError4("busy");
    const seq = override === void 0 ? sequence : viatomBound(override, 0, 255);
    if (override === void 0) sequence = (sequence + 1) % 255;
    let bytes;
    const result = await bounded2(async () => {
      try {
        bytes = await o.encode(command2, seq, body);
        check();
        let resolve, reject;
        const reply = new Promise((a, b) => {
          resolve = a;
          reject = b;
        });
        void reply.catch(() => {
        });
        request = { command: command2, sequence: seq, resolve, reject };
        await writePacket(bytes, sensitive.has(command2));
        return await reply;
      } finally {
        request = void 0;
        if (sensitive.has(command2)) bytes?.fill(0);
      }
    });
    check();
    return result;
  };
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: o.protocol,
          Error: ViatomError4
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError4("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError4("input");
    if (owners.has(link)) throw new ViatomError4("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError4("input");
    if (link.closed) throw new ViatomError4("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError4("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    await o.initialize(exchange);
    check();
  })().catch((e) => {
    throw normalize(e);
  });
  void ready.catch(fail);
  function close() {
    if (closing) return closing;
    closed = true;
    decoder.reset?.();
    if (transforms) {
      let slot;
      while (slot = transforms.shift()) eraseSensitive(slot.frame);
      pendingTransformFrames = inFlightBytes ? 1 : 0;
      pendingTransformBytes = inFlightBytes;
    }
    o.signal?.removeEventListener("abort", abort);
    request?.reject(
      failure ?? new ViatomError4(o.signal?.aborted ? "aborted" : "closed")
    );
    request = void 0;
    closing = new Promise(
      (resolve) => {
        let done = false;
        const finish = (forced, linkClosed) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve({ forced, linkClosed });
        }, timer = setTimeout(() => {
          if (owned || !link) life.abort();
          void Promise.resolve().then(() => o.dispose?.()).catch(() => {
          });
          if (owned) void link?.close().catch(() => {
          });
          finish(true, false);
        }, closeTimeout);
        void Promise.resolve().then(async () => {
          if (owned || !link) life.abort();
          const disposal = o.dispose ? Promise.resolve().then(() => o.dispose()).catch(() => false) : void 0;
          let forced = false, linkClosed = false;
          if (owned && link) {
            try {
              const r = await link.close();
              forced = r.forced !== false;
              linkClosed = !forced && link.closed;
            } catch {
              forced = true;
            }
          }
          if (linkClosed) {
            await Promise.allSettled([...pending]);
            if (!done) owners.delete(link);
          } else if (!link && pending.size) forced = true;
          if (disposal && !await disposal) forced = true;
          finish(forced, linkClosed);
        }).catch(() => finish(true, false));
      }
    );
    return closing;
  }
  async function operation(fn, signal) {
    check();
    if (busy) throw new ViatomError4("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError4("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      const result = await fn();
      check();
      return result;
    } catch (e) {
      void close();
      throw normalize(e);
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    exchange,
    send,
    signal: life.signal,
    operation,
    bounded: bounded2,
    fail,
    check,
    close,
    stats: () => ({
      frames,
      ...transforms ? { pendingTransformFrames, pendingTransformBytes } : {}
    })
  });
}

// src/integrations/viatom/bpm188/native.ts
var viatomBpm188Gatt = Object.freeze({
  service: "000018f0-0000-1000-8000-00805f9b34fb",
  command: "00002af1-0000-1000-8000-00805f9b34fb",
  response: "00002af0-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
function snapshotBpm188(input) {
  if (!input || input.profile !== "bpm188-sdk139" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || !Array.isArray(input.expectedVersion) || input.expectedVersion.length !== 2 || [...input.expectedVersion].some(
    (n) => !Number.isInteger(n) || n < 0 || n > 255
  ))
    throw new ViatomError5("input");
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 256);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedVersion: [input.expectedVersion[0], input.expectedVersion[1]]
  };
}
function bpm188HistoryPolicy(o = {}) {
  if (!o || typeof o !== "object") throw new ViatomError5("input");
  return {
    ...o,
    maxRecords: viatomBound(o.maxRecords ?? 4096, 1, 65536),
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 1, 67108864),
    timeoutMs: viatomBound(o.timeoutMs ?? 3e4, 1, 36e5)
  };
}
function createViatomBpm188(input) {
  const o = snapshotBpm188(input), decoder = createViatomBpm188Decoder(), queue = [], max = o.maxBufferedFrames ?? 32;
  let info, infoResponse, index = 0, received = 0, delivered = 0, discarded = 0, closing;
  let history;
  const pin = (frame) => {
    const value = decodeViatomBpm188Info(frame.payload);
    if (value.mainVersionRaw !== o.expectedVersion[0] || value.secondVersionRaw !== o.expectedVersion[1])
      throw new ViatomError5("ownership");
    info = value;
    infoResponse = frame;
    return structuredClone(value);
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomBpm188Gatt,
    decoder,
    encode: (command2) => encodeViatomBpm188Request(command2),
    matches: () => true,
    validate: () => {
    },
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![23, 24, 25, 26, 27].includes(frame.command)) return false;
      const data = decodeViatomBpm188Data(frame), entry = {
        kind: "bpm188-data",
        source: o.source,
        index: index++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt"
      };
      if (data.kind === "history-record") {
        const h = history, id = data.record.deviceUserIdRaw;
        if (!h || h.done) throw new ViatomError5("ownership");
        if ((id === 0 || id === 1) && h.ends[id])
          throw new ViatomError5("ownership");
        if (h.records.length >= h.maxRecords || h.bytes + frame.raw.length > h.maxBytes)
          throw new ViatomError5("capacity");
        h.records.push(entry);
        h.bytes += frame.raw.length;
        if (data.bankTerminal) {
          if (id !== 0 && id !== 1) throw new ViatomError5("unsupported");
          h.ends[id] = entry;
        }
        if (h.ends[0] && h.ends[1]) {
          h.done = true;
          h.resolve({
            source: o.source,
            requestRaw: encodeViatomBpm188Request(23),
            records: h.records,
            bankEnds: [h.ends[0], h.ends[1]],
            receivedBytes: h.bytes,
            complete: true,
            completion: "both-native-bank-terminals",
            integrity: "frame-xor-only"
          });
        }
        return true;
      }
      if (queue.length >= max) throw new ViatomError5("capacity");
      queue.push(entry);
      received++;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(3));
    }
  });
  const abortHistory = () => {
    let error = new ViatomError5("closed");
    try {
      session.check();
    } catch (e) {
      error = e;
    }
    history?.reject(error);
  };
  session.signal.addEventListener("abort", abortHistory, { once: true });
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError5("closed");
      return {
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        identity: "selected-link-and-firmware-only",
        mode: "readonly-push-and-history",
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established"
      };
    },
    getInfo: () => session.operation(async () => pin(await session.exchange(3))),
    getState: () => session.operation(async () => {
      const frame = await session.exchange(24), data = decodeViatomBpm188Data(frame);
      if (data.kind !== "state") throw new ViatomError5("format");
      return { data, frame };
    }),
    readHistory(options = {}) {
      const p = bpm188HistoryPolicy(options);
      return session.operation(
        async () => session.bounded(async () => {
          let resolve, reject;
          const result = new Promise((a, b) => {
            resolve = a;
            reject = b;
          });
          void result.catch(() => {
          });
          history = {
            records: [],
            ends: [void 0, void 0],
            bytes: 0,
            maxRecords: p.maxRecords,
            maxBytes: p.maxBytes,
            done: false,
            resolve,
            reject
          };
          try {
            await session.send(23);
            return await result;
          } finally {
            history = void 0;
          }
        }, p.timeoutMs),
        p.signal
      );
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r ?? null;
    },
    stats: () => ({
      ...session.stats(),
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      queuedFrames: queue.length,
      pendingBytes: decoder.bufferedBytes,
      historyActive: !!history
    }),
    close() {
      if (closing) return closing;
      abortHistory();
      session.signal.removeEventListener("abort", abortHistory);
      discarded += queue.length;
      queue.length = 0;
      const partialBytes = decoder.bufferedBytes;
      return closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        discardedFrames: discarded,
        partialBytes
      }));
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

// src/integrations/viatom/bpm188/device.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";
function viatomBpm188Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "pressure",
      "bloodPressure",
      "heartRate",
      "events",
      "profile"
    ].includes(k) || v !== true
  ) || ![0, 1].includes(input.deviceUserId))
    throw new ViatomError6("input");
  const o = snapshotBpm188(input), uid = input.deviceUserId, routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? {
          kind: "bpm188-profile",
          profile: { ...c.metadata(), selectedDeviceUserId: uid }
        } : c.read(),
        select: (r) => {
          if (r.kind === "bpm188-profile") return r.profile;
          const d = r.data;
          if ((d.kind === "result" || d.kind === "history-record") && d.record.deviceUserIdRaw !== uid)
            return;
          if (key === "pressure")
            return d.kind === "pressure" ? d : void 0;
          if (key === "bloodPressure")
            return d.kind === "result" ? d.record : void 0;
          if (key === "heartRate")
            return d.kind === "result" ? {
              values: Uint16Array.of(d.record.pulseRate),
              unit: "bpm",
              origin: "measurement-result",
              validity: "not-specified",
              clockBasis: "device-civil",
              calendar: d.record.calendar
            } : void 0;
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/bpm188-message",
                      value: r.frame.messageCodeRaw
                    },
                    channel: d.kind
                  }
                ]
              },
              raw: [r]
            };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:bpm188-sdk139",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_values, signal) => createViatomBpm188({ ...o, signal })
  });
}

// src/integrations/viatom/bpm188/history-device.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";
function viatomBpm188HistoryDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["bloodPressure", "heartRate", "profile"].includes(k) || v !== true
  ) || ![0, 1].includes(input.deviceUserId))
    throw new ViatomError7("input");
  const o = snapshotBpm188(input), uid = input.deviceUserId, p = bpm188HistoryPolicy(input.history), batch = viatomBound(input.batchRecords ?? 64, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (c) => {
          const metadata = c.profile();
          if (key === "profile")
            return { source: o.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(batch);
          return {
            source: o.source,
            metadata,
            kind: "records",
            block,
            done: block.done
          };
        },
        select: (r) => {
          if (r.kind === "profile") return r.metadata;
          if (!r.block.count) return;
          const rows = r.block.records.map((row) => row.data.record);
          return key === "bloodPressure" ? { records: rows } : {
            values: Uint16Array.from(rows, (row) => row.pulseRate),
            unit: "bpm",
            origin: "history-record",
            validity: "not-specified",
            clockBasis: "record-index",
            calendars: rows.map((row) => row.calendar)
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:bpm188-history",
    transport: o.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const c = createViatomBpm188({ ...o, signal });
      let history, metadata, failed = false, error;
      try {
        await c.ready;
        history = await c.readHistory({ ...p, signal });
        metadata = c.metadata();
      } catch (e) {
        failed = true;
        error = e;
      }
      const close = await c.close();
      if (failed) throw error;
      if (signal.aborted) throw new ViatomError7("aborted");
      if (close.forced || !close.linkClosed) throw new ViatomError7("transport");
      const nativeHistory = history, rows = nativeHistory.records.filter(
        (row) => row.data.record.deviceUserIdRaw === uid
      );
      let position = 0, closed = false;
      const profile = {
        native: metadata,
        selectedDeviceUserId: uid,
        selectedRecords: rows.length,
        complete: true,
        completion: nativeHistory.completion,
        integrity: nativeHistory.integrity
      }, acquisition = {
        requestRaw: nativeHistory.requestRaw,
        receivedBytes: nativeHistory.receivedBytes,
        bankTerminals: [0, 1],
        close
      };
      const check = () => {
        if (closed) throw new ViatomError7("closed");
      };
      return {
        get closed() {
          return closed;
        },
        profile() {
          check();
          return structuredClone(profile);
        },
        readBlock(requested = batch) {
          check();
          const n = viatomBound(requested, 1, 4096), start = position, count = Math.min(n, rows.length - position);
          position += count;
          return {
            start,
            count,
            done: position === rows.length,
            records: structuredClone(rows.slice(start, start + count))
          };
        },
        history() {
          check();
          return structuredClone(nativeHistory);
        },
        acquisition: () => structuredClone(acquisition),
        close() {
          closed = true;
        }
      };
    }
  });
}
export {
  ViatomError8 as ViatomError,
  createViatomBpm188,
  createViatomBpm188Decoder,
  decodeViatomBpm188Data,
  decodeViatomBpm188Info,
  decodeViatomBpm188Record,
  encodeViatomBpm188Request,
  viatomBpm188Device,
  viatomBpm188Gatt,
  viatomBpm188HistoryDevice
};
