// src/local/viatom/bioland.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

// src/integrations/viatom/bioland/codec.ts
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

// src/integrations/viatom/bioland/codec.ts
function viatomBiolandChecksum(input) {
  const b = viatomBytes(input, 4, 255);
  let n = 2;
  for (let i = 0; i < b.length - 1; i++) n = n + b[i] & 255;
  return n;
}
function snapshotBiolandClock(input) {
  if (!input || typeof input !== "object") throw new ViatomError2("input");
  const c = {
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    second: input.second
  };
  if (c.year < 2e3 || c.year > 2255 || !validCheckmeCalendar(c))
    throw new ViatomError2("input");
  return c;
}
function encodeViatomBiolandRequest(operation, clock) {
  if (operation !== "info" && operation !== "glucose")
    throw new ViatomError2("input");
  const c = snapshotBiolandClock(clock), b = Uint8Array.of(
    90,
    10,
    operation === "info" ? 0 : 3,
    c.year - 2e3,
    c.month,
    c.day,
    c.hour,
    c.minute,
    c.second,
    0
  );
  b[9] = viatomBiolandChecksum(b);
  return b;
}
function createViatomBiolandDecoder() {
  const b = new Uint8Array(255);
  let used = 0, need = 2, failed = false, ended = false, frames = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      b.fill(0);
      used = 0;
      need = 2;
      failed = false;
      ended = false;
      frames = 0;
    },
    finish() {
      if (failed || ended) throw new ViatomError2("closed");
      if (used) {
        failed = true;
        throw new ViatomError2("format");
      }
      ended = true;
      return { frames };
    },
    push(input) {
      if (failed || ended) throw new ViatomError2("closed");
      try {
        const data = viatomBytes(input, 0, 65536), out = [];
        for (const byte of data) {
          if (used === 0 && byte !== 85) throw new ViatomError2("format");
          b[used++] = byte;
          if (used === 2) {
            if (b[1] < 4) throw new ViatomError2("format");
            need = b[1];
          }
          if (used === need) {
            if (out.length === 256) throw new ViatomError2("capacity");
            const raw = b.slice(0, used);
            if (viatomBiolandChecksum(raw) !== raw[used - 1])
              throw new ViatomError2("format");
            out.push({
              family: "bioland-bgm",
              command: raw[2],
              declaredLength: raw[1],
              checksumRaw: raw[used - 1],
              raw,
              payload: raw.slice(3, -1)
            });
            frames++;
            used = 0;
            need = 2;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
}
function decodeViatomBiolandInfo(input) {
  const raw = viatomBytes(input, 0, 251), serialBytes = raw.slice(5);
  if (raw.length < 5) throw new ViatomError2("format");
  let serial = null;
  try {
    serial = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(serialBytes).replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
  } catch {
  }
  return {
    kind: "info",
    raw,
    versionRaw: raw[0],
    sdkVersion: String(raw[0]).split("").join("."),
    customerTypeRaw: raw[1],
    customerType: [
      "APPLE",
      "AIAOLE",
      "HAIER",
      "NULL",
      "XIAOMI",
      "CHANNEL",
      "KANWEI"
    ][raw[1]] ?? null,
    batteryRaw: raw[2],
    batteryOutsideDocumentedRange: raw[2] > 100,
    deviceTypeRaw: raw[3],
    deviceType: raw[3] === 1 ? "blood-pressure" : raw[3] === 2 ? "blood-glucose" : null,
    deviceCodeRaw: raw[4],
    serialBytes,
    serial
  };
}
function decodeViatomBiolandData(frame) {
  if (!frame || frame.family !== "bioland-bgm" || !Number.isInteger(frame.command) || frame.command < 0 || frame.command > 255)
    throw new ViatomError2("input");
  const raw = viatomBytes(frame.payload, 0, 251), min = (n) => {
    if (raw.length < n) throw new ViatomError2("format");
  };
  if (frame.command === 0) return decodeViatomBiolandInfo(raw);
  if (frame.command === 3) {
    min(8);
    const c = {
      year: 2e3 + raw[0],
      month: raw[1],
      day: raw[2],
      hour: raw[3],
      minute: raw[4]
    }, value = raw[6] | raw[7] << 8;
    return {
      kind: "glucose",
      raw,
      ...c,
      calendarValid: validCheckmeCalendar({ ...c, second: 0 }),
      clockBasis: "device-civil-minute",
      reservedRaw: raw[5],
      valueMgDl: value,
      unit: "mg/dL",
      documentedBoundary: value === 18 ? "lo-marker" : value === 707 ? "hi-marker" : null,
      valueMmolL: value / 18,
      sdkValueMmolL: Math.fround(value / 18),
      extensions: raw.slice(8)
    };
  }
  if (frame.command === 2) {
    min(2);
    return {
      kind: "countdown",
      raw,
      prefixRaw: raw[0],
      valueRaw: raw[1],
      extensions: raw.slice(2)
    };
  }
  if (frame.command === 5) return { kind: "no-data", raw };
  if (frame.command === 9) return { kind: "handshake", raw };
  return { kind: "opaque", command: frame.command, raw };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/bioland/native.ts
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

// src/integrations/viatom/bioland/native.ts
var viatomBiolandGatt = Object.freeze({
  service: "00001000-0000-1000-8000-00805f9b34fb",
  command: "00001001-0000-1000-8000-00805f9b34fb",
  response: "00001002-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
function snapshotBioland(input) {
  if (!input || input.profile !== "bioland-bgm-sdk139" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError5("input");
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 65536, 1, 4194304);
  const expectedInfoPayload = input.expectedInfoPayload === void 0 ? void 0 : viatomBytes(input.expectedInfoPayload, 5, 251);
  if (expectedInfoPayload) decodeViatomBiolandInfo(expectedInfoPayload);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    startupInfoClock: input.startupInfoClock === void 0 ? void 0 : snapshotBiolandClock(input.startupInfoClock)
  };
}
var clockBytes = (c) => Uint8Array.of(c.year - 2e3, c.month, c.day, c.hour, c.minute, c.second);
function createViatomBioland(input) {
  const o = snapshotBioland(input), decoder = createViatomBiolandDecoder(), capacity = o.maxBufferedFrames ?? 32, budget = o.maxBufferedBytes ?? 65536, queue = createViatomQueue(capacity);
  let info, infoResponse, received = 0, delivered = 0, queuedBytes = 0, discarded = 0, terminal, closing;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
    terminal?.();
  };
  const acceptInfo = (frame) => {
    const next = decodeViatomBiolandInfo(frame.payload), pin = o.expectedInfoPayload;
    if (pin && (pin.length !== frame.payload.length || pin.some((b, i) => b !== frame.payload[i])))
      throw new ViatomError5("ownership");
    info = next;
    infoResponse = structuredClone(frame);
    return next;
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomBiolandGatt,
    decoder,
    rejectPartialWithoutRequest: false,
    matches: () => true,
    encode: (command, _seq, body) => {
      if (command !== 0 && command !== 3 || body.length !== 6)
        throw new ViatomError5("input");
      return encodeViatomBiolandRequest(command === 0 ? "info" : "glucose", {
        year: 2e3 + body[0],
        month: body[1],
        day: body[2],
        hour: body[3],
        minute: body[4],
        second: body[5]
      });
    },
    validate: (frame) => {
      decodeViatomBiolandData(frame);
      if (frame.command === 0) acceptInfo(frame);
    },
    onUnsolicited: (frame) => {
      const data = decodeViatomBiolandData(frame);
      if (data.kind === "info") acceptInfo(frame);
      const reading = {
        kind: "bioland-bgm-data",
        source: o.source,
        index: received++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt"
      };
      if (terminal && (data.kind === "glucose" || data.kind === "no-data")) {
        const resolve = terminal;
        terminal = void 0;
        delivered++;
        resolve(reading);
        return true;
      }
      const extra = data.kind === "info" ? data.serialBytes.length : data.kind === "glucose" || data.kind === "countdown" ? data.extensions.length : 0, charge = frame.raw.length + frame.payload.length + data.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError5("capacity");
      queue.push({ reading, charge });
      queuedBytes += charge;
      return true;
    },
    initialize: async (exchange) => {
      if (o.startupInfoClock) await exchange(0, clockBytes(o.startupInfoClock));
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => ({
      profile: o.profile,
      model: "Bioland-BGM",
      sdkModelId: 82,
      deviceId: o.expectedDeviceId,
      identity: info && o.expectedInfoPayload ? "selected-link-info-pin" : "selected-link",
      ...info ? {
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse)
      } : {},
      startupInfoClock: o.startupInfoClock ? { ...o.startupInfoClock } : void 0,
      automaticClockGeneration: false,
      automaticPolling: false,
      requestClockEffect: "not-established",
      continuity: "not-established",
      gattConflict: "SDK1.3.9-write1001-vs-manufacturer-readme1003"
    }),
    async getInfo(inputClock) {
      const c = snapshotBiolandClock(inputClock);
      return session.operation(async () => {
        const frame = await session.exchange(0, clockBytes(c));
        const data = decodeViatomBiolandInfo(frame.payload);
        return { data, frame, requestClock: c };
      });
    },
    async getGlucose(inputClock) {
      const c = snapshotBiolandClock(inputClock);
      return session.operation(async () => {
        const next = new Promise((resolve) => {
          terminal = resolve;
        });
        try {
          const request = await session.send(3, clockBytes(c)), reading = await session.bounded(() => next);
          session.check();
          if (!reading) throw new ViatomError5("closed");
          return {
            reading,
            request: request.raw,
            correlation: "host-request-window"
          };
        } finally {
          terminal = void 0;
        }
      });
    },
    async read() {
      await session.ready;
      session.check();
      const slot = queue.shift();
      if (!slot) return null;
      queuedBytes -= slot.charge;
      delivered++;
      return slot.reading;
    },
    stats: () => ({
      ...session.stats(),
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      queuedFrames: queue.size,
      queuedBytes,
      discardedFrames: discarded,
      pendingBytes: decoder.bufferedBytes
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        discardedFrames: discarded,
        partialBytes,
        nativeAcquisitionStopped: false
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

// src/integrations/viatom/bioland/device.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";
function viatomBiolandDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["glucose", "events", "profile"].includes(k) || v !== true
  ))
    throw new ViatomError6("input");
  const o = snapshotBioland(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? {
          kind: "bioland-profile",
          source: o.source,
          profile: c.metadata()
        } : c.read(),
        select: (r) => {
          if (r.kind === "bioland-profile") return r.profile;
          const d = r.data;
          if (key === "glucose")
            return d.kind === "glucose" || d.kind === "no-data" ? d : void 0;
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/bioland-bgm-message",
                      value: r.frame.command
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
    id: "viatom:bioland-bgm",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomBioland({ ...o, signal })
  });
}
export {
  ViatomError7 as ViatomError,
  createViatomBioland,
  createViatomBiolandDecoder,
  decodeViatomBiolandData,
  decodeViatomBiolandInfo,
  encodeViatomBiolandRequest,
  viatomBiolandChecksum,
  viatomBiolandDevice,
  viatomBiolandGatt
};
