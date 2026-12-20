// src/integrations/viatom/aoj20a/codec.ts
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

// src/integrations/viatom/aoj20a/codec.ts
function viatomAoj20aChecksum(bytes) {
  let n = 0;
  for (let i = 1; i < bytes.length - 1; i++) n ^= bytes[i];
  return n;
}
function encodeViatomAoj20aRequest(command) {
  if (!["info", "history", "temperature"].includes(command))
    throw new ViatomError2("input");
  const bytes = new Uint8Array(command === "temperature" ? 8 : 5);
  bytes.set([
    170,
    1,
    command === "info" ? 213 : command === "history" ? 211 : 209,
    command === "temperature" ? 3 : 0
  ]);
  bytes[bytes.length - 1] = viatomAoj20aChecksum(bytes);
  return bytes;
}
function createViatomAoj20aDecoder() {
  const buffer = new Uint8Array(260);
  let used = 0, expected = 4, failed = false;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      buffer.fill(0);
      used = 0;
      expected = 4;
      failed = false;
    },
    push(input) {
      if (failed) throw new ViatomError2("closed");
      const bytes = viatomBytes(input, 1, 65536), frames = [];
      let p = 0;
      try {
        while (p < bytes.length) {
          const n = Math.min(expected - used, bytes.length - p);
          buffer.set(bytes.subarray(p, p + n), used);
          used += n;
          p += n;
          if (used < expected) continue;
          if (expected === 4) {
            if (buffer[0] !== 170 || buffer[1] !== 1)
              throw new ViatomError2("format");
            expected = 5 + (buffer[2] === 193 ? 3 : buffer[2] === 206 ? 1 : buffer[3]);
            continue;
          }
          const raw = buffer.slice(0, used);
          if (viatomAoj20aChecksum(raw) !== raw[raw.length - 1])
            throw new ViatomError2("format");
          frames.push({
            family: "aoj20a",
            command: raw[2],
            declaredLength: raw[3],
            payload: raw.slice(4, -1),
            raw
          });
          if (frames.length > 256) throw new ViatomError2("capacity");
          used = 0;
          expected = 4;
        }
        return frames;
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
}
var mode = (n) => n === 1 ? "adult-forehead" : n === 2 ? "child-forehead" : n === 3 ? "ear" : n === 4 ? "object" : null;
function decodeViatomAoj20aInfo(input) {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length < 3) throw new ViatomError2("format");
  const batteryLevelRaw = raw[1] >>> 4;
  return {
    raw,
    modeRaw: raw[0],
    mode: mode(raw[0]),
    batteryByteRaw: raw[1],
    batteryLevelRaw,
    batteryUnknownBits: raw[1] & 15,
    batteryPercent: batteryLevelRaw >= 1 && batteryLevelRaw <= 10 ? batteryLevelRaw * 10 : null,
    versionRaw: raw[2],
    sdkVersion: String(raw[2]).split("").join("."),
    extension: raw.subarray(3)
  };
}
function decodeViatomAoj20aTemperature(input) {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length !== 3) throw new ViatomError2("format");
  const temperatureRaw = raw[0] << 8 | raw[1], valueCelsius = temperatureRaw / 100;
  return {
    kind: "temperature",
    raw,
    temperatureRaw,
    valueCelsius,
    sdkValueCelsius: Math.fround(valueCelsius),
    unit: "degC",
    modeRaw: raw[2],
    mode: mode(raw[2])
  };
}
function decodeViatomAoj20aError(input) {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length !== 1) throw new ViatomError2("format");
  const codeRaw = raw[0];
  return {
    kind: "device-error",
    raw,
    codeRaw,
    reason: codeRaw === 225 ? "ambient-out-of-range" : codeRaw === 226 ? "object-below-range" : codeRaw === 227 ? "object-above-range" : codeRaw === 228 ? "body-below-range" : codeRaw === 229 ? "body-above-range" : null
  };
}
function decodeViatomAoj20aRecord(input) {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length < 8) throw new ViatomError2("format");
  const year = 2e3 + raw[1], month = raw[2], day = raw[3], hour = raw[4], minute = raw[5], temperatureRaw = raw[6] << 8 | raw[7], valueCelsius = temperatureRaw / 100;
  return {
    raw,
    extension: raw.subarray(8),
    numberRaw: raw[0],
    year,
    month,
    day,
    hour,
    minute,
    calendarValid: validCheckmeCalendar({
      year,
      month,
      day,
      hour,
      minute,
      second: 0
    }),
    clockBasis: "device-civil-minute",
    temperatureRaw,
    valueCelsius,
    sdkValueCelsius: Math.fround(valueCelsius),
    unit: "degC"
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/aoj20a/native.ts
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
  async function send(command, body = new Uint8Array()) {
    check();
    if (request) throw new ViatomError4("busy");
    const seq = sequence;
    sequence = (sequence + 1) % 255;
    let bytes;
    try {
      await bounded2(async () => {
        try {
          bytes = await o.encode(command, seq, body);
          await writePacket(bytes, sensitive.has(command));
        } finally {
          if (sensitive.has(command)) bytes?.fill(0);
        }
      });
    } finally {
      if (sensitive.has(command)) bytes?.fill(0);
    }
    check();
    return { raw: bytes, acknowledgement: "transport-write-only" };
  }
  const exchange = async (command, body = new Uint8Array(), override) => {
    check();
    if (request) throw new ViatomError4("busy");
    const seq = override === void 0 ? sequence : viatomBound(override, 0, 255);
    if (override === void 0) sequence = (sequence + 1) % 255;
    let bytes;
    const result = await bounded2(async () => {
      try {
        bytes = await o.encode(command, seq, body);
        check();
        let resolve, reject;
        const reply = new Promise((a, b) => {
          resolve = a;
          reject = b;
        });
        void reply.catch(() => {
        });
        request = { command, sequence: seq, resolve, reject };
        await writePacket(bytes, sensitive.has(command));
        return await reply;
      } finally {
        request = void 0;
        if (sensitive.has(command)) bytes?.fill(0);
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

// src/integrations/viatom/aoj20a/native.ts
var viatomAoj20aGatt = Object.freeze({
  service: "0000ffe0-0000-1000-8000-00805f9b34fb",
  command: "0000ffe2-0000-1000-8000-00805f9b34fb",
  response: "0000ffe1-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
function snapshotAoj20a(input) {
  if (!input || input.profile !== "aoj20a-sdk139-readonly" || [
    "family",
    "model",
    "expectedSerial",
    "startup",
    "setTime",
    "deleteHistory"
  ].some((k) => Object.hasOwn(input, k)))
    throw new ViatomError5("input");
  if (input.expectedVersionRaw !== void 0)
    viatomBound(input.expectedVersionRaw, 0, 255);
  viatomBound(input.maxQueuedPackets ?? 32, 1, 4096);
  viatomBound(input.maxQueuedBytes ?? 65536, 1, 4194304);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function createViatomAoj20a(input) {
  const o = snapshotAoj20a(input), capacity = o.maxQueuedPackets ?? 32, budget = o.maxQueuedBytes ?? 65536, queue = createViatomQueue(
    capacity
  );
  let info, infoResponse, receivedPackets = 0, queuedBytes = 0, discardedPackets = 0;
  let temperatureWaiter;
  let history;
  const clear = () => {
    discardedPackets += queue.clear();
    queuedBytes = 0;
    temperatureWaiter?.();
    history?.queue.clear();
    history?.wake?.();
  };
  function pin(frame) {
    const next = decodeViatomAoj20aInfo(frame.payload);
    if (o.expectedVersionRaw !== void 0 && o.expectedVersionRaw !== next.versionRaw)
      throw new ViatomError5("ownership");
    info = next;
    infoResponse = frame;
    return structuredClone(next);
  }
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomAoj20aGatt,
    decoder: createViatomAoj20aDecoder(),
    rejectPartialWithoutRequest: false,
    encode: (command) => encodeViatomAoj20aRequest(
      command === 197 ? "info" : command === 195 ? "history" : command === 193 ? "temperature" : (() => {
        throw new ViatomError5("input");
      })()
    ),
    matches: () => true,
    validate: () => {
    },
    onUnsolicited: (frame) => {
      if (frame.command === 195) {
        if (!history || history.ended) return false;
        if (frame.payload.length >= 8 && ++history.received > history.max)
          throw new ViatomError5("capacity");
        if (frame.payload.length < 8) history.ended = true;
        history.queue.push(frame);
        history.wake?.();
        return true;
      }
      if (frame.command !== 193 && frame.command !== 206) return false;
      const charge = frame.raw.length + 2 * frame.payload.length;
      if (!temperatureWaiter && (queue.size >= capacity || charge > budget - queuedBytes))
        throw new ViatomError5("capacity");
      const data = frame.command === 193 ? decodeViatomAoj20aTemperature(frame.payload) : decodeViatomAoj20aError(frame.payload), reading = {
        kind: "aoj20a-live",
        source: o.source,
        index: receivedPackets++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt"
      };
      if (temperatureWaiter) {
        const resolve = temperatureWaiter;
        temperatureWaiter = void 0;
        resolve(reading);
      } else {
        queue.push({ reading, charge });
        queuedBytes += charge;
      }
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(197));
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  let closing;
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info || !infoResponse) throw new ViatomError5("closed");
      return {
        model: "AOJ-20A",
        sdkModelId: 18,
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        identity: "selected-link-no-native-serial",
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        mode: "readonly-passive",
        automaticClockSync: false,
        automaticPolling: false
      };
    },
    getInfo: () => session.operation(async () => pin(await session.exchange(197))),
    read: () => session.operation(async () => {
      const next = queue.shift();
      if (!next) return null;
      queuedBytes -= next.charge;
      return next.reading;
    }),
    requestTemperature: () => session.operation(async () => {
      const reply = new Promise(
        (resolve) => {
          temperatureWaiter = resolve;
        }
      );
      try {
        await session.send(193);
        const next = await session.bounded(() => reply);
        session.check();
        if (!next) throw new ViatomError5("closed");
        return next;
      } finally {
        temperatureWaiter = void 0;
      }
    }),
    async readHistory(input2 = {}) {
      if (!input2 || typeof input2 !== "object") throw new ViatomError5("input");
      const p = { ...input2 }, max = viatomBound(p.maxRecords ?? 256, 0, 4096), duration = viatomBound(p.timeoutMs ?? 3e4, 1, 3e5);
      if (p.onRecord !== void 0 && typeof p.onRecord !== "function")
        throw new ViatomError5("input");
      return session.operation(
        () => session.bounded(async () => {
          const active = {
            queue: createViatomQueue(max + 1),
            max,
            received: 0,
            ended: false,
            wake: void 0
          };
          history = active;
          const records = [], frames = [];
          try {
            const request = await session.send(195);
            for (; ; ) {
              session.check();
              const frame = active.queue.shift();
              if (!frame) {
                await new Promise((resolve) => {
                  active.wake = resolve;
                });
                active.wake = void 0;
                continue;
              }
              if (frame.payload.length < 8)
                return {
                  source: o.source,
                  model: "AOJ-20A",
                  records,
                  frames,
                  end: frame,
                  request: request.raw,
                  complete: true,
                  completion: "source-C3-terminator"
                };
              const record = decodeViatomAoj20aRecord(frame.payload);
              records.push(record);
              frames.push(frame);
              if (p.onRecord)
                await session.bounded(async () => {
                  await p.onRecord(
                    structuredClone(record),
                    structuredClone(frame)
                  );
                });
            }
          } finally {
            active.queue.clear();
            active.wake?.();
            if (history === active) history = void 0;
          }
        }, duration),
        p.signal
      );
    },
    stats: () => ({
      ...session.stats(),
      receivedPackets,
      queuedPackets: queue.size,
      queuedBytes,
      discardedPackets
    }),
    close: () => {
      if (closing) return closing;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        discardedPackets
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

// src/integrations/viatom/aoj20a/device.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";
function viatomAoj20aDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["temperature", "events", "profile"].includes(k) || v !== true
  ))
    throw new ViatomError6("input");
  const o = snapshotAoj20a(input), routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          kind: "aoj20a-profile",
          source: o.source,
          profile: c.metadata()
        } : c.read(),
        select: (r) => k === "profile" ? r.kind === "aoj20a-profile" ? r.profile : void 0 : r.kind === "aoj20a-live" ? k === "temperature" || r.data.kind === "device-error" ? r.data : void 0 : void 0
      }
    ])
  );
  return pullDevice({
    id: "viatom:aoj20a",
    transport: o.source.transport,
    routes,
    connect: (_input, signal) => createViatomAoj20a({ ...o, signal })
  });
}
export {
  createViatomAoj20a,
  createViatomAoj20aDecoder,
  decodeViatomAoj20aError,
  decodeViatomAoj20aInfo,
  decodeViatomAoj20aRecord,
  decodeViatomAoj20aTemperature,
  encodeViatomAoj20aRequest,
  viatomAoj20aChecksum,
  viatomAoj20aDevice,
  viatomAoj20aGatt
};
