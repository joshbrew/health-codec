// src/local/viatom/airbp.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

// src/integrations/viatom/airbp/codec.ts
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
function viatomCrc8(bytes2) {
  let crc = 0;
  for (const b of bytes2) {
    crc ^= b;
    for (let i = 0; i < 8; i++)
      crc = crc & 128 ? (crc << 1 ^ 7) & 255 : crc << 1 & 255;
  }
  return crc;
}

// src/integrations/viatom/checkme/calendar.ts
var monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function validCheckmeCalendar(value) {
  if (!value || !Number.isInteger(value.year) || value.year < 1 || value.year > 9999 || !Number.isInteger(value.month) || value.month < 1 || value.month > 12 || !Number.isInteger(value.day) || value.day < 1 || !Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23 || !Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59 || !Number.isInteger(value.second) || value.second < 0 || value.second > 59) return false;
  const leap = value.year % 4 === 0 && (value.year % 100 !== 0 || value.year % 400 === 0);
  return value.day <= (value.month === 2 && leap ? 29 : monthDays[value.month - 1]);
}
function checkmeCalendar(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), year = d.getUint16(0, true), month = b[2], day = b[3], hour = b[4], minute = b[5], second = b[6];
  const value = {
    year,
    month,
    day,
    hour,
    minute,
    second,
    valid: false
  };
  value.valid = validCheckmeCalendar(value);
  return value;
}

// src/integrations/viatom/airbp/codec.ts
function encodeViatomAirBpRequest(command) {
  if (![0, 225, 228].includes(command)) throw new ViatomError2("input");
  const bytes2 = Uint8Array.of(165, 0, 0, command, 0, 0, 0, 0, 0);
  bytes2[8] = viatomCrc8(bytes2.subarray(0, 8));
  return bytes2;
}
function createViatomAirBpDecoder(maxPayloadBytes = 8192) {
  const max = viatomBound(maxPayloadBytes, 1, 65535), scratch = new Uint8Array(max + 9);
  let count = 0, needed = 8, failed = false;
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
          if (needed === 8) {
            if (scratch[0] !== 165 || scratch[1] !== 0)
              throw new ViatomError2("format");
            const length = new DataView(scratch.buffer).getUint32(4, true) & 2147483647;
            if (length > max) throw new ViatomError2("capacity");
            needed = length + 9;
            continue;
          }
          const raw = scratch.slice(0, needed);
          if (viatomCrc8(raw.subarray(0, -1)) !== raw.at(-1))
            throw new ViatomError2("format");
          if (frames.length >= 256) throw new ViatomError2("capacity");
          frames.push({
            family: "airbp",
            command: raw[3],
            packet: 0,
            ackRaw: raw[2],
            status: raw[7] >>> 7,
            payload: raw.slice(8, -1),
            raw
          });
          count = 0;
          needed = 8;
        }
        return frames;
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
}
var bytes = (b, min) => {
  if (!(b instanceof Uint8Array)) throw new ViatomError2("input");
  if (b.length < min) throw new ViatomError2("format");
  return viatomBytes(b, min);
};
var view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
function decodeViatomAirBpInfo(input) {
  const raw = bytes(input, 43), d = view(raw), serialBytes = raw.slice(9, 20);
  let end = serialBytes.length;
  while (end && serialBytes[end - 1] === 0) end--;
  const serial = String.fromCharCode(...serialBytes.subarray(0, end));
  if (!/^[\x20-\x7e]{1,11}$/.test(serial)) throw new ViatomError2("format");
  return {
    profile: "airbp-sdk139-info43",
    raw,
    hardwareByteRaw: raw[0],
    firmware: [raw[4], raw[3], raw[2], raw[1]],
    bootloader: [raw[8], raw[7], raw[6], raw[5]],
    serial,
    serialBytes,
    deviceType: d.getUint16(20, true),
    protocolVersion: [raw[23], raw[22]],
    calendar: checkmeCalendar(raw.subarray(24, 31)),
    communicateMaxLengthRaw: d.getUint16(31, true),
    protocolMaxLengthRaw: d.getUint16(33, true),
    branchBytes: raw.slice(35, 43)
  };
}
function decodeViatomAirBpBattery(input) {
  const raw = bytes(input, 4), millivoltsRaw = view(raw).getUint16(2, true);
  return {
    raw,
    stateRaw: raw[0],
    state: ["normal", "charging", "charged", "low"][raw[0]] ?? null,
    percentRaw: raw[1],
    millivoltsRaw,
    volts: millivoltsRaw / 1e3
  };
}
function decodeViatomAirBpConfig(input) {
  const raw = bytes(input, 30), d = view(raw);
  return {
    raw,
    previousCalibrationZeroRaw: d.getUint32(0, true),
    lastCalibrationZeroRaw: d.getUint32(4, true),
    calibrationSlopeRaw: d.getUint32(8, true),
    slopePressureRaw: d.getUint16(12, true),
    stopPressureRaw: d.getUint16(14, true),
    sleepTicksRaw: d.getUint32(16, true),
    calibrationTicksRaw: d.getUint32(20, true),
    resetTicksRaw: d.getUint32(24, true),
    sleepFlagRaw: raw[28],
    beepCodeRaw: raw[29],
    beepOn: raw[29] === 0
  };
}
var states = [
  "inflating",
  "stop-pumping",
  "measuring",
  "result",
  "pump-again",
  "failed-noise",
  "failed-weak-signal",
  "failed-air-leak",
  "failed-air-blocked",
  "system-error",
  "insufficient-pumping",
  "over-range",
  "pressure-over-300-stop-pumping",
  "pump-timeout",
  "result-irregular-heartbeat",
  "result-disturbance",
  "finished-user-deflate",
  "finished-over-pumped"
];
function decodeViatomAirBpLive(command, input) {
  if (command === 4 || command === 8) {
    const raw = bytes(input, 4), d = view(raw), pressureRaw = d.getUint16(0, true), secondWordRaw = d.getUint16(2, true);
    return {
      kind: "pressure",
      raw,
      pressureRaw,
      valueMmHg: pressureRaw / 100,
      sdkPressureMmHg: Math.trunc(pressureRaw / 100),
      secondWordRaw,
      secondWordSdkScaled: Math.trunc(secondWordRaw / 100),
      unit: "mmHg"
    };
  }
  if (command === 6) {
    const raw = bytes(input, 1);
    if (raw.length > 4) throw new ViatomError2("format");
    let codeRaw = 0;
    for (let i = 0; i < raw.length; i++) codeRaw += raw[i] * 2 ** (8 * i);
    return {
      kind: "state",
      raw,
      codeRaw,
      sdkSignedCode: codeRaw | 0,
      state: states[codeRaw] ?? null
    };
  }
  if (command === 7) {
    const raw = bytes(input, 16), d = view(raw);
    return {
      kind: "result",
      raw,
      calendar: checkmeCalendar(raw.subarray(0, 7)),
      clockBasis: "device-civil",
      stateCodeRaw: raw[7],
      state: states[raw[7]] ?? null,
      systolicRaw: d.getUint16(8, true),
      diastolicRaw: d.getUint16(10, true),
      meanRaw: d.getUint16(12, true),
      pulseRate: d.getUint16(14, true),
      pressureUnit: "native",
      validity: "not-specified"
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

// src/integrations/viatom/airbp/native.ts
import { ViatomError as ViatomError5, viatomGatt as viatomGatt2 } from "../viatom-types.js";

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
  function receive(bytes2, nativeReceiptTimeMs, channel) {
    if (closed) return;
    const receivedTimeMs = nativeReceiptTimeMs ?? Date.now();
    let parsed = [];
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError4("input");
      parsed = decoder.push(bytes2, channel);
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
  async function writePacket(bytes2, sensitive2 = false) {
    const width = Math.min(20, link.maxWriteBytes);
    for (let p = 0; p < bytes2.length; p += width) {
      check();
      const part = bytes2.slice(p, p + width);
      try {
        await track(link.write(part));
      } finally {
        if (sensitive2) part.fill(0);
      }
      if (p + width < bytes2.length && pause) await waitPause();
    }
  }
  async function send(command, body = new Uint8Array()) {
    check();
    if (request) throw new ViatomError4("busy");
    const seq = sequence;
    sequence = (sequence + 1) % 255;
    let bytes2;
    try {
      await bounded2(async () => {
        try {
          bytes2 = await o.encode(command, seq, body);
          await writePacket(bytes2, sensitive.has(command));
        } finally {
          if (sensitive.has(command)) bytes2?.fill(0);
        }
      });
    } finally {
      if (sensitive.has(command)) bytes2?.fill(0);
    }
    check();
    return { raw: bytes2, acknowledgement: "transport-write-only" };
  }
  const exchange = async (command, body = new Uint8Array(), override) => {
    check();
    if (request) throw new ViatomError4("busy");
    const seq = override === void 0 ? sequence : viatomBound(override, 0, 255);
    if (override === void 0) sequence = (sequence + 1) % 255;
    let bytes2;
    const result = await bounded2(async () => {
      try {
        bytes2 = await o.encode(command, seq, body);
        check();
        let resolve, reject;
        const reply = new Promise((a, b) => {
          resolve = a;
          reject = b;
        });
        void reply.catch(() => {
        });
        request = { command, sequence: seq, resolve, reject };
        await writePacket(bytes2, sensitive.has(command));
        return await reply;
      } finally {
        request = void 0;
        if (sensitive.has(command)) bytes2?.fill(0);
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

// src/integrations/viatom/airbp/native.ts
var viatomAirBpGatt = viatomGatt2.oxy;
function snapshotAirBp(input) {
  const p = input?.expectedInfo;
  if (!input || input.profile !== "airbp-sdk139" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || !p || typeof p.serial !== "string" || !/^[\x20-\x7e]{1,11}$/.test(p.serial) || typeof p.branch !== "string" || !/^[\x20-\x7e]{8}$/.test(p.branch) || !Array.isArray(p.firmware) || p.firmware.length !== 4 || [...p.firmware].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError5("input");
  viatomBound(p.deviceType, 0, 65535);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 256);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfo: {
      serial: p.serial,
      branch: p.branch,
      firmware: [p.firmware[0], p.firmware[1], p.firmware[2], p.firmware[3]],
      deviceType: p.deviceType
    }
  };
}
function createViatomAirBp(input) {
  const o = snapshotAirBp(input), max = o.maxBufferedFrames ?? 32, decoder = createViatomAirBpDecoder(o.maxPayloadBytes), queue = [];
  let info, infoResponse, received = 0, delivered = 0, discarded = 0, closing;
  const validate = (frame) => {
    if (frame.status !== 0) throw new ViatomError5("device", frame.status);
  };
  const pin = (frame) => {
    const next = decodeViatomAirBpInfo(frame.payload), p = o.expectedInfo;
    if (next.serial !== p.serial || new TextDecoder().decode(next.branchBytes) !== p.branch || next.deviceType !== p.deviceType || next.firmware.some((n, i) => n !== p.firmware[i]))
      throw new ViatomError5("ownership");
    info = next;
    infoResponse = frame;
    return structuredClone(next);
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomAirBpGatt,
    decoder,
    encode: (command) => encodeViatomAirBpRequest(command),
    matches: () => true,
    validate,
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![4, 6, 7, 8].includes(frame.command)) return false;
      validate(frame);
      const data = decodeViatomAirBpLive(
        frame.command,
        frame.payload
      );
      if (queue.length >= max) throw new ViatomError5("capacity");
      queue.push({
        kind: "airbp-live",
        source: o.source,
        index: received++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt"
      });
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(225));
    }
  });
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
        mode: "readonly-push",
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established"
      };
    },
    getInfo: () => session.operation(async () => pin(await session.exchange(225))),
    getBattery: () => session.operation(async () => {
      const frame = await session.exchange(228);
      return { data: decodeViatomAirBpBattery(frame.payload), frame };
    }),
    getConfig: () => session.operation(async () => {
      const frame = await session.exchange(0);
      return { data: decodeViatomAirBpConfig(frame.payload), frame };
    }),
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r ?? null;
    },
    stats: () => ({
      ...session.stats(),
      receivedPushFrames: received,
      deliveredPushFrames: delivered,
      queuedFrames: queue.length,
      pendingBytes: decoder.bufferedBytes,
      discardedFrames: discarded
    }),
    close() {
      if (closing) return closing;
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

// src/integrations/viatom/airbp/device.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";
function viatomAirBpDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "pressure",
      "bloodPressure",
      "heartRate",
      "events",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError6("input");
  const o = snapshotAirBp(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? { kind: "airbp-profile", profile: c.metadata() } : c.read(),
        select: (r) => {
          if (r.kind === "airbp-profile") return r.profile;
          if (key === "pressure")
            return r.data.kind === "pressure" ? r.data : void 0;
          if (key === "bloodPressure")
            return r.data.kind === "result" ? r.data : void 0;
          if (key === "heartRate")
            return r.data.kind === "result" ? {
              values: Uint16Array.of(r.data.pulseRate),
              unit: "bpm",
              origin: "measurement-result",
              validity: "not-specified",
              clockBasis: "device-civil",
              calendar: r.data.calendar
            } : void 0;
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/airbp-command",
                      value: r.frame.command
                    },
                    channel: r.data.kind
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
    id: "viatom:airbp-sdk139",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_values, signal) => createViatomAirBp({ ...o, signal })
  });
}
export {
  ViatomError7 as ViatomError,
  createViatomAirBp,
  createViatomAirBpDecoder,
  decodeViatomAirBpBattery,
  decodeViatomAirBpConfig,
  decodeViatomAirBpInfo,
  decodeViatomAirBpLive,
  encodeViatomAirBpRequest,
  viatomAirBpDevice,
  viatomAirBpGatt
};
