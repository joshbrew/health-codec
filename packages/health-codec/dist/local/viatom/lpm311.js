// src/local/viatom/lpm311.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";

// src/integrations/viatom/lpm311/codec.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";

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

// src/integrations/viatom/fixed-frame.ts
import { ViatomError as ViatomError2 } from "../viatom-types.js";
function createViatomFixedFrameDecoder(size, header, map) {
  viatomBound(size, 1, 65536);
  if (header.length > size || header.some((b) => !Number.isInteger(b) || b < 0 || b > 255))
    throw new ViatomError2("input");
  const prefix = Uint8Array.from(header), scratch = new Uint8Array(size);
  let used = 0, frames = 0, failed = false, ended = false;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      scratch.fill(0);
      used = frames = 0;
      failed = ended = false;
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
        const bytes = viatomBytes(input, 0, 65536), out = [];
        for (const b of bytes) {
          if (used < prefix.length && b !== prefix[used])
            throw new ViatomError2("format");
          scratch[used++] = b;
          if (used === size) {
            if (out.length === 256) throw new ViatomError2("capacity");
            out.push(map(scratch.slice()));
            used = 0;
            frames++;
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

// src/integrations/viatom/checkme/calendar.ts
var monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function validCheckmeCalendar(value) {
  if (!value || !Number.isInteger(value.year) || value.year < 1 || value.year > 9999 || !Number.isInteger(value.month) || value.month < 1 || value.month > 12 || !Number.isInteger(value.day) || value.day < 1 || !Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23 || !Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59 || !Number.isInteger(value.second) || value.second < 0 || value.second > 59) return false;
  const leap = value.year % 4 === 0 && (value.year % 100 !== 0 || value.year % 400 === 0);
  return value.day <= (value.month === 2 && leap ? 29 : monthDays[value.month - 1]);
}

// src/integrations/viatom/lpm311/codec.ts
var text = (b) => String.fromCharCode(...b);
var trim = (s) => s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
var utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var sdkUtf8 = new TextDecoder("utf-8", { ignoreBOM: true });
var decimal = (s) => /^[0-9]+$/.test(s) ? Number(s) : null;
var digit = (c) => /^[0-9a-f]$/i.test(c) ? parseInt(c, 16) : -1;
var encodeViatomLpm311DataRequest = () => Uint8Array.of(99, 111, 110, 110, 101, 99, 116);
function createViatomLpm311Decoder() {
  return createViatomFixedFrameDecoder(44, [], (raw) => ({
    family: "lpm311",
    raw,
    payload: raw.slice(),
    integrity: "size-only-no-header-or-checksum"
  }));
}
var bounds = {
  "mg/dL": {
    cholesterol: [100, 500],
    hdl: [15, 100],
    triglycerides: [45, 650],
    calculatedLdl: [50, 190]
  },
  "mmol/L": {
    cholesterol: [2.59, 12.93],
    hdl: [0.39, 2.59],
    triglycerides: [0.51, 7.34],
    calculatedLdl: [1.29, 4.91]
  }
};
function display(unit, key, value) {
  if (unit !== 0 && unit !== 1 || value === null)
    return { kind: "unavailable" };
  if (key === "calculatedCholesterolHdlRatio")
    return value === 0 ? { kind: "missing" } : { kind: "value", value };
  const [min, max] = bounds[unit === 0 ? "mmol/L" : "mg/dL"][key];
  if (key === "calculatedLdl" && value <= 0) return { kind: "missing" };
  return value < min ? { kind: "below", threshold: min } : value > max ? { kind: "above", threshold: max } : { kind: "value", value };
}
function decodeViatomLpm311Data(frame) {
  if (!frame || frame.family !== "lpm311" || frame.integrity !== "size-only-no-header-or-checksum")
    throw new ViatomError3("input");
  const raw = viatomBytes(frame.raw, 44, 44), dateText = {
    year: text(raw.slice(0, 4)),
    month: text(raw.slice(4, 6)),
    day: text(raw.slice(6, 8)),
    hour: text(raw.slice(8, 10)),
    minute: text(raw.slice(10, 12)),
    second: text(raw.slice(12, 14))
  }, fields = Object.fromEntries(
    Object.entries(dateText).map(([k, v]) => [k, decimal(v)])
  ), sdkDate = Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, v ?? 0])
  ), unitText = text(raw.slice(40, 41)), unitCode = decimal(unitText), sdkUnit = unitCode ?? 0, unit = unitCode === 0 ? "mmol/L" : unitCode === 1 ? "mg/dL" : null;
  function analyte(start) {
    const hex = text(raw.slice(start, start + 8)), valid = /^[0-9a-f]{8}$/i.test(hex), word = valid ? parseInt(hex, 16) : null, signedWord = word === null ? null : word | 0, sourceMissing = hex[0] === "f";
    let sdkWord = 0;
    if (!sourceMissing) {
      if ([...hex].some((c2) => c2.charCodeAt(0) > 127)) sdkWord = null;
      else
        for (let i = 0; i < 8; i += 2)
          sdkWord = sdkWord << 8 | (digit(hex[i]) << 4) + digit(hex[i + 1]) & 255;
    }
    return {
      reported: {
        hex,
        word,
        signedWord,
        sourceMissing,
        value: sourceMissing || signedWord === null || unit === null ? null : signedWord / (unitCode === 0 ? 100 : 1)
      },
      sdk: sdkWord === null ? null : sdkWord / (sdkUnit === 0 ? 100 : 1)
    };
  }
  const c = analyte(15), h = analyte(23), t = analyte(31), cv = c.sdk, hv = h.sdk, tv = t.sdk, known = sdkUnit === 0 || sdkUnit === 1, ldl = !known ? 0 : cv === null || hv === null || tv === null ? null : cv === 0 || hv === 0 || tv === 0 ? 0 : cv - hv - tv / (sdkUnit === 0 ? 2.2 : 5), ranges = bounds[sdkUnit === 0 ? "mmol/L" : "mg/dL"], ratio = !known ? 0 : cv === null || hv === null ? null : cv === 0 || hv === 0 || cv < ranges.cholesterol[0] || cv > ranges.cholesterol[1] || hv < ranges.hdl[0] || hv > ranges.hdl[1] ? 0 : cv / hv, userRaw = raw.slice(41);
  let user = null;
  try {
    user = trim(utf8.decode(userRaw));
  } catch {
  }
  return {
    kind: "lipids",
    raw,
    dateText,
    calendar: {
      ...fields,
      valid: Object.values(fields).every((v) => v !== null) && validCheckmeCalendar(fields),
      clockBasis: "device-local-civil-unspecified-zone"
    },
    reservedRaw: { byte14: raw[14], byte39: raw[39] },
    unitText,
    unitCode,
    unit,
    reported: {
      cholesterol: c.reported,
      hdl: h.reported,
      triglycerides: t.reported
    },
    userRaw,
    user,
    sdk: {
      calendar: sdkDate,
      unitCode: sdkUnit,
      cholesterol: cv,
      hdl: hv,
      triglycerides: tv,
      calculatedLdl: ldl,
      calculatedCholesterolHdlRatio: ratio,
      display: {
        cholesterol: display(sdkUnit, "cholesterol", cv),
        hdl: display(sdkUnit, "hdl", hv),
        triglycerides: display(sdkUnit, "triglycerides", tv),
        calculatedLdl: display(sdkUnit, "calculatedLdl", ldl),
        calculatedCholesterolHdlRatio: display(
          sdkUnit,
          "calculatedCholesterolHdlRatio",
          ratio
        )
      },
      user: trim(sdkUtf8.decode(userRaw))
    }
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/lpm311/native.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError5, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError4("capacity");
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
    throw new ViatomError5("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError5("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError5("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError5 ? e : new ViatomError5("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError5(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError5("transport");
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
            failure ??= new ViatomError5("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError5(o.signal?.aborted ? "aborted" : "closed")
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
      if (!o.matches(stamped, r.sequence)) throw new ViatomError5("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError5("ownership");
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
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError5("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError5("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError5("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError5("ownership");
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
          reject(failure ?? new ViatomError5("closed"));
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
    if (request) throw new ViatomError5("busy");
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
    if (request) throw new ViatomError5("busy");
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
          Error: ViatomError5
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError5("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError5("input");
    if (owners.has(link)) throw new ViatomError5("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError5("input");
    if (link.closed) throw new ViatomError5("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError5("ownership");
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
      failure ?? new ViatomError5(o.signal?.aborted ? "aborted" : "closed")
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
    if (busy) throw new ViatomError5("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError5("aborted"));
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

// src/integrations/viatom/lpm311/native.ts
var viatomLpm311Gatt = Object.freeze({
  service: "0000ffe0-0000-1000-8000-00805f9b34fb",
  command: "0000ffe1-0000-1000-8000-00805f9b34fb",
  response: "0000ffe1-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
function snapshotLpm311(input) {
  if (!input || input.profile !== "lpm311-sdk139" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || input.startup !== void 0 && !["passive", "request-data"].includes(input.startup) || [
    "expectedSerial",
    "expectedSerialBytes",
    "expectedInfoPayload",
    "setTime",
    "pollIntervalMs",
    "model",
    "sampleRateHz",
    "recordCount"
  ].some((k) => Object.hasOwn(input, k)))
    throw new ViatomError6("input");
  viatomBound(input.requestDelayMs ?? 1e3, 0, 3e4);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function createViatomLpm311(input) {
  const o = snapshotLpm311(input), delay = o.requestDelayMs ?? 1e3, capacity = o.maxBufferedFrames ?? 128, budget = o.maxBufferedBytes ?? 1048576, decoder = createViatomLpm311Decoder(), queue = createViatomQueue(
    capacity
  );
  let received = 0, delivered = 0, discarded = 0, queuedBytes = 0, closing;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomLpm311Gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    encode: (command) => {
      if (command !== 0) throw new ViatomError6("unsupported");
      return encodeViatomLpm311DataRequest();
    },
    matches: () => false,
    validate: () => {
    },
    initialize: async () => {
    },
    onUnsolicited: (frame) => {
      const data = decodeViatomLpm311Data(frame), strings = [
        ...Object.values(data.dateText),
        data.unitText,
        ...Object.values(data.reported).map((a) => a.hex),
        data.user ?? "",
        data.sdk.user
      ], charge = frame.raw.byteLength + frame.payload.byteLength + data.raw.byteLength + data.userRaw.byteLength + strings.reduce((sum, s) => sum + s.length * 2, 0);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError6("capacity");
      queue.push({
        charge,
        reading: {
          kind: "lpm311-data",
          source: o.source,
          index: received++,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
          clockBasis: "host-receipt"
        }
      });
      queuedBytes += charge;
      return true;
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const request = () => session.operation(async () => {
    let timer;
    try {
      await session.bounded(
        () => new Promise((resolve) => {
          timer = setTimeout(resolve, delay);
        })
      );
      session.check();
      const sent = await session.send(0);
      return {
        raw: sent.raw,
        command: "connect",
        requestDelayMs: delay,
        acknowledgement: "not-provided",
        acquisitionComplete: false
      };
    } finally {
      clearTimeout(timer);
    }
  });
  const ready = session.ready.then(async () => {
    if (o.startup === "request-data") await request();
  });
  void ready.catch(session.fail);
  const take = () => {
    const r = queue.shift();
    if (!r) return null;
    queuedBytes -= r.charge;
    delivered++;
    return r.reading;
  };
  return Object.freeze({
    ready,
    get closed() {
      return session.closed;
    },
    async requestData() {
      await ready;
      return request();
    },
    async read() {
      await ready;
      session.check();
      return take();
    },
    async readBatch(limit = 64) {
      const count = viatomBound(limit, 1, 256);
      await ready;
      session.check();
      const out = [];
      while (out.length < count) {
        const r = take();
        if (!r) break;
        out.push(r);
      }
      return out;
    },
    metadata: () => ({
      profile: o.profile,
      model: "LPM311",
      sdkModelId: 78,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-no-native-identity",
      integrity: "size-only-no-header-or-checksum",
      startup: o.startup ?? "passive",
      requestDelayMs: delay,
      automaticPolling: false,
      automaticClockSync: false,
      transferCompletion: "not-established",
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget
    }),
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      pendingBytes: decoder.bufferedBytes,
      receivedRecords: received,
      deliveredRecords: delivered,
      discardedRecords: discarded
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        discardedRecords: discarded,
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

// src/integrations/viatom/lpm311/device.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";
function viatomLpm311Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["lipids", "events", "profile"].includes(k) || v !== true
  ))
    throw new ViatomError7("input");
  const o = snapshotLpm311(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? { kind: "lpm311-profile", profile: c.metadata() } : c.read(),
        select: (r) => r.kind === "lpm311-profile" ? r.profile : key === "lipids" ? r.data : {
          data: {
            events: [
              {
                clock: r.clock,
                code: {
                  system: "viatom/lpm311-record",
                  value: "lipids"
                },
                channel: "lipids"
              }
            ]
          },
          raw: [r]
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:lpm311",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomLpm311({ ...o, signal })
  });
}
export {
  ViatomError8 as ViatomError,
  createViatomLpm311,
  createViatomLpm311Decoder,
  decodeViatomLpm311Data,
  encodeViatomLpm311DataRequest,
  viatomLpm311Device,
  viatomLpm311Gatt
};
