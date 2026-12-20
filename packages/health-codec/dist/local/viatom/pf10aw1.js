// src/local/viatom/pf10aw1.ts
import { ViatomError as ViatomError14 } from "../viatom-types.js";

// src/integrations/viatom/pf10aw1/codec.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";

// src/integrations/viatom/info38.ts
import { ViatomError } from "../viatom-types.js";
function readViatomInfo38(raw, serialPolicy = "ascii") {
  if (raw.length < 38) throw new ViatomError("format");
  const sn = serialPolicy === "ascii" ? raw[37] : Math.min(raw[37], 18);
  if (sn > 18 || 38 + sn > raw.length) throw new ViatomError("format");
  const serialBytes = raw.slice(38, 38 + sn);
  if (serialPolicy === "ascii" && serialBytes.some((b) => b < 32 || b > 126))
    throw new ViatomError("format");
  const word2 = (bytes, at) => bytes[at] | bytes[at + 1] << 8;
  return {
    hardware: raw[0],
    firmware: [raw[4], raw[3], raw[2], raw[1]],
    bootloader: [raw[8], raw[7], raw[6], raw[5]],
    branchBytes: raw.slice(9, 17),
    fileVersion: raw[17],
    projectId: word2(raw, 18),
    deviceType: word2(raw, 20),
    protocolBytes: [raw[22], raw[23]],
    calendar: {
      year: word2(raw, 24),
      month: raw[26],
      day: raw[27],
      hour: raw[28],
      minute: raw[29],
      second: raw[30]
    },
    maxPacketLength: word2(raw, 31),
    serial: new TextDecoder().decode(serialBytes),
    serialBytes,
    raw
  };
}

// src/integrations/viatom/codec.ts
import {
  ViatomError as ViatomError2
} from "../viatom-types.js";
var viatomBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ViatomError2("input");
  return n;
};
function viatomBytes(input, min = 0, max = 65535) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new ViatomError2("input");
  if (input.length < min || input.length > max)
    throw new ViatomError2("capacity");
  return new Uint8Array(input);
}
function viatomCrc8(bytes) {
  let crc = 0;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++)
      crc = crc & 128 ? (crc << 1 ^ 7) & 255 : crc << 1 & 255;
  }
  return crc;
}
function encodeViatomRequest(family, command, sequence = 0, payload = new Uint8Array(0)) {
  if (![
    "oxy",
    "oxy2",
    "er1",
    "er2",
    "er3",
    "ecn",
    "lepod",
    "bp2",
    "bp2w",
    "lpbp2w",
    "bp3",
    "pf10aw1",
    "oxy-s3",
    "oxy-s2",
    "oxy-si"
  ].includes(family))
    throw new ViatomError2("input");
  viatomBound(command, 0, 255);
  viatomBound(sequence, 0, family === "oxy" ? 65535 : 255);
  const body = viatomBytes(payload), out = new Uint8Array(body.length + 8);
  out.set([family === "oxy" ? 170 : 165, command, command ^ 255]);
  if (family === "oxy") {
    out[3] = sequence & 255;
    out[4] = sequence >> 8;
  } else {
    out[3] = 0;
    out[4] = sequence;
  }
  out[5] = body.length & 255;
  out[6] = body.length >> 8;
  out.set(body, 7);
  out[out.length - 1] = viatomCrc8(out.subarray(0, -1));
  return out;
}
function createViatomDecoder(family, maxPayloadBytes = 8192) {
  if (![
    "oxy",
    "oxy2",
    "er1",
    "er2",
    "er3",
    "ecn",
    "lepod",
    "bp2",
    "bp2w",
    "lpbp2w",
    "bp3",
    "pf10aw1",
    "oxy-s3",
    "oxy-s2",
    "oxy-si"
  ].includes(family))
    throw new ViatomError2("input");
  const limit = viatomBound(maxPayloadBytes, 1, 65535), buffer = new Uint8Array(limit + 8);
  let used = 0, expected = 7, failed = false;
  return {
    /** Nonzero means a partial native frame remains;never discard it to assume a no-reply handshake succeeded. */
    get bufferedBytes() {
      return used;
    },
    reset() {
      buffer.fill(0);
      used = 0;
      expected = 7;
      failed = false;
    },
    push(input) {
      if (failed) throw new ViatomError2("closed");
      const bytes = viatomBytes(input, 1, 65536), frames = [];
      let p = 0, sensitiveInput = false;
      try {
        while (p < bytes.length) {
          const n = Math.min(expected - used, bytes.length - p);
          buffer.set(bytes.subarray(p, p + n), used);
          used += n;
          p += n;
          if (family !== "oxy" && used >= 2 && buffer[1] === 255)
            sensitiveInput = true;
          if (used < expected) continue;
          if (expected === 7) {
            if (buffer[0] !== (family === "oxy" ? 85 : 165) || (buffer[1] ^ buffer[2]) !== 255)
              throw new ViatomError2("format");
            const length = buffer[5] | buffer[6] << 8;
            if (length > limit) throw new ViatomError2("capacity");
            expected = length + 8;
            continue;
          }
          const raw = buffer.slice(0, used);
          if (viatomCrc8(raw.subarray(0, -1)) !== raw[raw.length - 1]) {
            if (family !== "oxy" && raw[1] === 255) raw.fill(0);
            throw new ViatomError2("format");
          }
          frames.push({
            family,
            sequence: family === "oxy" ? raw[3] | raw[4] << 8 : raw[4],
            status: family === "oxy" ? raw[1] : raw[3],
            command: family === "oxy" ? void 0 : raw[1],
            payload: raw.slice(7, -1),
            raw
          });
          if (frames.length > 64) throw new ViatomError2("capacity");
          if (family !== "oxy" && raw[1] === 255) buffer.fill(0, 0, used);
          used = 0;
          expected = 7;
        }
        return frames;
      } catch (e) {
        failed = true;
        for (const frame of frames)
          if (frame.command === 255) {
            frame.raw.fill(0);
            frame.payload.fill(0);
          }
        throw e;
      } finally {
        if (sensitiveInput) {
          bytes.fill(0);
          if (failed) buffer.fill(0);
        }
      }
    }
  };
}
var word = (b, o) => b[o] | b[o + 1] << 8;
function decodeViatomBattery(input) {
  const raw = viatomBytes(input, 4, 8192);
  return { state: raw[0], percent: raw[1], millivolts: word(raw, 2), raw };
}

// src/integrations/viatom/five-byte-wave.ts
function projectViatomByteWave(raw, count = raw.length) {
  const sourceSamples = raw.slice(0, count);
  return {
    sourceSamples,
    samples: sourceSamples.map((n) => n & 127),
    highBits: sourceSamples.map((n) => n >>> 7),
    extensions: raw.slice(count)
  };
}
function projectViatomFiveByteWave(raw) {
  return projectViatomByteWave(raw, 5);
}

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError3
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError3("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}

// src/integrations/viatom/pf10aw1/codec.ts
function createViatomPf10Aw1Decoder(maxPayloadBytes) {
  const d = createViatomDecoder("pf10aw1", maxPayloadBytes);
  return {
    get bufferedBytes() {
      return d.bufferedBytes;
    },
    reset: d.reset,
    push: (input) => d.push(input)
  };
}
function encodeViatomPf10Aw1Request(command, sequence = 0, payload = new Uint8Array()) {
  if (![0, 2, 3, 225, 228, 241, 242, 243, 244].includes(command) || !(payload instanceof Uint8Array))
    throw new ViatomError4("input");
  if (command === 2 || command === 3) {
    if (payload.length !== 1 || payload[0] > 1) throw new ViatomError4("input");
  } else if (command === 242) {
    if (payload.length !== 20 || payload.slice(16).some((n) => n !== 0) || decodeViatomPf10Aw1FileList(Uint8Array.of(1, ...payload.slice(0, 16))).entries[0].requestName === null)
      throw new ViatomError4("input");
  } else if (command === 243) {
    if (payload.length !== 4) throw new ViatomError4("input");
  } else if (payload.length) throw new ViatomError4("input");
  return encodeViatomRequest("pf10aw1", command, sequence, payload);
}
function decodeViatomPf10Aw1Info(input) {
  const raw = viatomBytes(input, 38, 8192), { projectId: _, ...fields } = readViatomInfo38(raw, "sdk-utf8");
  return {
    ...fields,
    family: "pf10aw1",
    headerProfile: "pf10aw1-sdk139-info38",
    serialLengthRaw: raw[37],
    reserved18To19: raw.slice(18, 20),
    reserved33To36: raw.slice(33, 37),
    extensions: raw.slice(38 + Math.min(raw[37], 18))
  };
}
function decodeViatomPf10Aw1Config(input) {
  const raw = viatomBytes(input, 18, 65535);
  return {
    kind: "config",
    spo2Low: raw[0],
    pulseHigh: raw[1],
    pulseLow: raw[2],
    alarmSwitchRaw: raw[3],
    alarmEnabled: raw[3] === 1,
    measureModeRaw: raw[4],
    beepSwitchRaw: raw[5],
    beepEnabled: raw[5] === 1,
    languageRaw: raw[6],
    bleSwitchRaw: raw[7],
    bleEnabled: raw[7] === 1,
    energySavingModeRaw: raw[8],
    reserved9To16: raw.slice(9, 17),
    utcRaw: raw[17],
    sdkUtcSigned: raw[17] >= 128 ? raw[17] - 256 : raw[17],
    extensions: raw.slice(18),
    raw
  };
}
function decodeViatomPf10Aw1Live(command, input) {
  if (![4, 5, 6].includes(command)) throw new ViatomError4("input");
  const raw = viatomBytes(input, command === 6 ? 4 : 5, 65535);
  if (command === 4)
    return {
      kind: "parameters",
      spo2: raw[0],
      pulseRate: raw[1],
      perfusionIndexRaw: raw[2],
      perfusionIndexPercent: raw[2] / 10,
      flagsRaw: raw[3],
      probeOff: !!(raw[3] & 2),
      batteryFlagsRaw: raw[4],
      batteryQuarter: raw[4] >>> 6,
      validity: "not-specified",
      extensions: raw.slice(5),
      raw
    };
  if (command === 5) {
    const w = projectViatomFiveByteWave(raw);
    return {
      kind: "wave",
      ...w,
      sdkInvertedSamples: w.samples.map((n) => 127 - n),
      sampleRateHz: null,
      cadenceVerified: false,
      unit: "native-count",
      raw
    };
  }
  return {
    kind: "working-status",
    modeRaw: raw[0],
    stepRaw: raw[1],
    parameter1LowRaw: raw[2],
    parameter2Raw: raw[3],
    parameter1: raw[2] + ([2, 3].includes(raw[0]) ? raw[3] << 8 : 0),
    mode: { 1: "spot-check", 2: "continuous", 3: "menu" }[raw[0]] ?? null,
    step: ["prepare", "measuring", "saved", "short-not-saved"][raw[1]] ?? null,
    extensions: raw.slice(4),
    raw
  };
}
function decodeViatomPf10Aw1FileList(input) {
  const raw = viatomBytes(input, 1, 65535), count = raw[0], end = 1 + count * 16;
  if (raw.length < end) throw new ViatomError4("format");
  return {
    count,
    entries: Array.from({ length: count }, (_, index) => {
      const rawName = raw.slice(1 + index * 16, 17 + index * 16), zero = rawName.indexOf(0), at = zero < 0 ? 16 : zero, body = rawName.slice(0, at);
      let requestName = null;
      if (body.every((n) => n < 128) && rawName.slice(at).every((n) => n === 0)) {
        const name = new TextDecoder().decode(body);
        try {
          encodeViatomFileName("oxy2", name);
          requestName = name;
        } catch {
        }
      }
      return {
        index,
        rawName,
        utf8: new TextDecoder().decode(rawName),
        requestName
      };
    }),
    extensions: raw.slice(end),
    raw
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/pf10aw1/native.ts
import { ViatomError as ViatomError8, viatomGatt as viatomGatt2 } from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError6, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError5("capacity");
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
    throw new ViatomError6("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError6("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError6("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError6 ? e : new ViatomError6("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError6("transport");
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
            failure ??= new ViatomError6("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed")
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
      if (!o.matches(stamped, r.sequence)) throw new ViatomError6("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError6("ownership");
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
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError6("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError6("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError6("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError6("ownership");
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
          reject(failure ?? new ViatomError6("closed"));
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
    if (request) throw new ViatomError6("busy");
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
    if (request) throw new ViatomError6("busy");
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
          Error: ViatomError6
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError6("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError6("input");
    if (owners.has(link)) throw new ViatomError6("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError6("input");
    if (link.closed) throw new ViatomError6("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError6("ownership");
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
      failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed")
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
    if (busy) throw new ViatomError6("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError6("aborted"));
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

// src/integrations/viatom/file-transfer.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";
var fileOptionKeys = /* @__PURE__ */ new Set([
  "maxBytes",
  "maxChunks",
  "timeoutMs",
  "signal",
  "onChunk"
]);
function createViatomFileTransfer(session, source, family, policy = {}) {
  const exchange = policy.exchange ?? session.exchange, [startCommand, dataCommand, endCommand] = policy.commands ?? [
    242,
    243,
    244
  ];
  let state = "none";
  return {
    fileReadClosed: () => state === "none" ? null : state === "closed",
    async readFile(selection, options = {}) {
      if (!options || typeof options !== "object" || Array.isArray(options) || Reflect.ownKeys(options).some((k) => !fileOptionKeys.has(k)))
        throw new ViatomError7("input");
      const name = policy.displayName ? policy.displayName(selection) : selection;
      if (typeof name !== "string" || !name) throw new ViatomError7("input");
      const body = policy.encodeName ? policy.encodeName(selection) : encodeViatomFileName("oxy2", selection), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
      if (onChunk !== void 0 && typeof onChunk !== "function")
        throw new ViatomError7("input");
      if (signal?.aborted) throw new ViatomError7("aborted");
      return session.operation(async () => {
        const timer = setTimeout(
          () => session.fail(new ViatomError7("deadline")),
          duration
        );
        let end, attempted = false;
        try {
          attempted = true;
          state = "possibly-open";
          const start = await exchange(startCommand, body);
          if (policy.sizeReplyBytes ? start.payload.length !== policy.sizeReplyBytes : start.payload.length < 4)
            throw new ViatomError7("format");
          const size = new DataView(
            start.payload.buffer,
            start.payload.byteOffset,
            start.payload.byteLength
          ).getUint32(0, true);
          if (!size) throw new ViatomError7("format");
          if (size > max) throw new ViatomError7("capacity");
          const bytes = new Uint8Array(size);
          let offset = 0, chunks = 0;
          while (offset < size) {
            if (chunks >= maxChunks) throw new ViatomError7("capacity");
            const position = new Uint8Array(4);
            new DataView(position.buffer).setUint32(0, offset, true);
            const frame = await exchange(dataCommand, position), n = frame.payload.length;
            if (!n || n > size - offset) throw new ViatomError7("format");
            bytes.set(frame.payload, offset);
            if (onChunk)
              await session.bounded(async () => {
                await onChunk({
                  source,
                  family,
                  name,
                  offset,
                  total: size,
                  block: chunks,
                  done: offset + n === size,
                  raw: frame
                });
              });
            offset += n;
            chunks++;
          }
          end = await exchange(endCommand);
          state = "closed";
          return {
            source,
            family,
            name,
            bytes,
            declaredBytes: size,
            chunks,
            start,
            end,
            complete: true
          };
        } finally {
          try {
            if (attempted && !end && !session.closed) {
              await exchange(endCommand);
              state = "closed";
            }
          } finally {
            clearTimeout(timer);
          }
        }
      }, signal);
    }
  };
}

// src/integrations/viatom/pf10aw1/native.ts
var viatomPf10Aw1Gatt = viatomGatt2.oxy2;
var viatomPf10Aw1Profiles = Object.freeze({
  "PF-10AW-1": 123,
  "PF-10BWS": 126,
  "SA10AW-PU": 133,
  "PF10BW-VE": 134,
  "PF10AW-ME": 181
});
function snapshotPf10Aw1(input) {
  if (!input || input.profile !== "pf10aw1-sdk139" || !Object.hasOwn(viatomPf10Aw1Profiles, input.model) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || !["echo-request", "preserve"].includes(input.responseCounter))
    throw new ViatomError8("input");
  const max = viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535), expectedInfoPayload = viatomBytes(
    input.expectedInfoPayload,
    38,
    Math.min(max, 8192)
  );
  decodeViatomPf10Aw1Info(expectedInfoPayload);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  if (input.streams !== void 0 && (!input.streams || typeof input.streams !== "object" || Array.isArray(input.streams) || !Object.keys(input.streams).length || Object.entries(input.streams).some(
    ([k, v]) => !["parameters", "wave"].includes(k) || typeof v !== "boolean"
  )))
    throw new ViatomError8("input");
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    streams: input.streams ? { ...input.streams } : void 0
  };
}
function createViatomPf10Aw1(input) {
  const o = snapshotPf10Aw1(input), decoder = createViatomPf10Aw1Decoder(o.maxPayloadBytes), queue = createViatomQueue(o.maxBufferedFrames ?? 128);
  let info, infoResponse, received = 0, delivered = 0, waves = 0, closing;
  const pin = (frame) => {
    if (frame.payload.length !== o.expectedInfoPayload.length || frame.payload.some((b, i) => b !== o.expectedInfoPayload[i]))
      throw new ViatomError8("ownership");
    info = decodeViatomPf10Aw1Info(frame.payload);
    infoResponse = frame;
    return { data: structuredClone(info), frame: structuredClone(frame) };
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomPf10Aw1Gatt,
    decoder,
    encode: (command, sequence, body) => encodeViatomPf10Aw1Request(
      command,
      sequence,
      body
    ),
    matches: (f, seq) => o.responseCounter === "preserve" || f.sequence === seq,
    validate: (f) => {
      if (f.status !== 1) throw new ViatomError8("device", f.status);
    },
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![4, 5, 6].includes(frame.command)) return false;
      const data = decodeViatomPf10Aw1Live(
        frame.command,
        frame.payload
      ), start = waves;
      queue.push({
        kind: "pf10aw1-live",
        source: o.source,
        index: received,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt",
        ...data.kind === "wave" ? { waveStartIndex: start } : {}
      });
      received++;
      if (data.kind === "wave") waves += data.sourceSamples.length;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(225));
      for (const stream of ["parameters", "wave"])
        if (o.streams?.[stream] !== void 0)
          await exchange(
            stream === "parameters" ? 2 : 3,
            Uint8Array.of(o.streams[stream] ? 1 : 0)
          );
    }
  });
  const transfer = createViatomFileTransfer(session, o.source, "pf10aw1", {
    sizeReplyBytes: 4
  });
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError8("closed");
      return {
        profile: o.profile,
        model: o.model,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        identity: "selected-link-and-full-info",
        responseCounter: o.responseCounter,
        responseStatus: 1,
        pushStatusPolicy: "preserve-native",
        requestedStreams: o.streams ? { ...o.streams } : void 0,
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established"
      };
    },
    getInfo: () => session.operation(async () => pin(await session.exchange(225))),
    getBattery: () => session.operation(async () => {
      const frame = await session.exchange(228);
      return { data: decodeViatomBattery(frame.payload), frame };
    }),
    getConfig: () => session.operation(async () => {
      const frame = await session.exchange(0);
      return { data: decodeViatomPf10Aw1Config(frame.payload), frame };
    }),
    listFiles: () => session.operation(async () => {
      const frame = await session.exchange(241);
      return { data: decodeViatomPf10Aw1FileList(frame.payload), frame };
    }),
    readFile: (name, options) => transfer.readFile(name, options),
    setStreaming: (stream, enabled) => {
      if (!["parameters", "wave"].includes(stream) || typeof enabled !== "boolean")
        return Promise.reject(new ViatomError8("input"));
      return session.operation(async () => {
        const frame = await session.exchange(
          stream === "parameters" ? 2 : 3,
          Uint8Array.of(enabled ? 1 : 0)
        );
        return { data: { stream, enabled, raw: frame.payload.slice() }, frame };
      });
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      receivedPushFrames: received,
      deliveredPushFrames: delivered,
      retainedWaveSamples: waves,
      pendingBytes: decoder.bufferedBytes
    }),
    close() {
      if (closing) return closing;
      const discardedFrames = queue.clear(), partialBytes = decoder.bufferedBytes;
      return closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        fileReadClosed: transfer.fileReadClosed(),
        discardedFrames,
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

// src/integrations/viatom/pf10aw1/device.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";
function viatomPf10Aw1Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["oxygenSaturation", "heartRate", "ppg", "events", "profile"].includes(
      k
    ) || v !== true
  ))
    throw new ViatomError9("input");
  const o = snapshotPf10Aw1(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? { kind: "pf10aw1-profile", profile: c.metadata() } : c.read(),
        select: (r) => {
          if (r.kind === "pf10aw1-profile") return r.profile;
          const d = r.data;
          if (key === "oxygenSaturation" || key === "heartRate")
            return d.kind === "parameters" ? {
              values: Uint8Array.of(
                key === "oxygenSaturation" ? d.spo2 : d.pulseRate
              ),
              unit: key === "oxygenSaturation" ? "%" : "bpm",
              parameters: d,
              validity: "not-specified",
              clockBasis: "host-receipt",
              sampleRateHz: null
            } : void 0;
          if (key === "ppg")
            return d.kind === "wave" ? {
              ...d,
              startIndex: r.waveStartIndex,
              clockBasis: "host-retained-sample-index",
              continuity: "not-established"
            } : void 0;
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/pf10aw1-command",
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
    id: `viatom:pf10aw1:${o.model}`,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_v, signal) => createViatomPf10Aw1({ ...o, signal })
  });
}

// src/integrations/viatom/pf10aw1/recording.ts
import { ViatomError as ViatomError11 } from "../viatom-types.js";

// src/integrations/viatom/byte-pair-cursor.ts
import { ViatomError as ViatomError10 } from "../viatom-types.js";
function createViatomBytePairCursor(body) {
  if (body.length % 2) throw new ViatomError10("format");
  let bytes = body, position = 0;
  const count = body.length / 2;
  return {
    read(records) {
      if (!bytes) throw new ViatomError10("closed");
      viatomBound(records, 1, 16384);
      const start = position, size = Math.min(records, count - position), raw = bytes.slice(position * 2, (position + size) * 2), oxygenSaturation = new Uint8Array(size), pulseRate = new Uint8Array(size);
      for (let i = 0; i < size; i++) {
        oxygenSaturation[i] = raw[i * 2];
        pulseRate[i] = raw[i * 2 + 1];
      }
      position += size;
      return {
        start,
        count: size,
        done: position === count,
        oxygenSaturation,
        pulseRate,
        raw
      };
    },
    close() {
      bytes = void 0;
    }
  };
}

// src/integrations/viatom/pf10aw1/recording.ts
function pf10Aw1RecordingPolicy(o) {
  if (!o || o.profile !== "pf10aw1-sdk139-oxy10-48" || o.checksum !== "preserve")
    throw new ViatomError11("input");
  viatomBound(o.expectedVersion, 0, 255);
  viatomBound(o.expectedFileType, 0, 255);
  viatomBound(o.expectedDeviceModel, 0, 65535);
  viatomBound(o.expectedMagic, 0, 4294967295);
  return { ...o, maxBytes: viatomBound(o.maxBytes ?? 4194304, 58, 67108864) };
}
function openViatomPf10Aw1Recording(input, options) {
  const p = pf10Aw1RecordingPolicy(options), raw = viatomBytes(input, 58, p.maxBytes);
  if ((raw.length - 58) % 2) throw new ViatomError11("format");
  const t = raw.length - 48, d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), u32 = (n) => d.getUint32(n, true), records = (raw.length - 58) / 2;
  if (raw[0] !== p.expectedVersion || raw[1] !== p.expectedFileType || d.getUint16(8, true) !== p.expectedDeviceModel || u32(t + 4) !== p.expectedMagic)
    throw new ViatomError11("ownership");
  const metadata = {
    profile: p.profile,
    fileVersion: raw[0],
    fileType: raw[1],
    deviceModel: d.getUint16(8, true),
    header: raw.slice(0, 10),
    reservedHeader2To7: raw.slice(2, 8),
    trailer: raw.slice(t),
    checksumRaw: u32(t),
    checksumValidation: "not-established",
    magicRaw: u32(t + 4),
    startSecondsRaw: u32(t + 8),
    declaredSizeRaw: u32(t + 12),
    sdkDeclaredSizeSigned: d.getInt32(t + 12, true),
    intervalRaw: raw[t + 16],
    channelTypeRaw: raw[t + 17],
    channelBytesRaw: raw[t + 18],
    reservedTrailer19To47: raw.slice(t + 19),
    records,
    declaredSizeMatchesRecords: u32(t + 12) === records,
    clockBasis: "record-index",
    cadence: "not-established",
    validity: "not-specified"
  };
  const cursor = createViatomBytePairCursor(raw.subarray(10, t));
  let bytes = raw;
  const check = () => {
    if (!bytes) throw new ViatomError11("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    profile() {
      check();
      return structuredClone(metadata);
    },
    readBlock(records2 = 512) {
      check();
      return cursor.read(records2);
    },
    bytes() {
      check();
      return bytes.slice();
    },
    close() {
      cursor.close();
      bytes = void 0;
    }
  };
}

// src/integrations/viatom/pf10aw1/recording-device.ts
import { ViatomError as ViatomError13 } from "../viatom-types.js";

// src/integrations/viatom/file-acquisition.ts
import { ViatomError as ViatomError12 } from "../viatom-types.js";
function prepareViatomFileAcquisition(input, maxBytes, snapshot, open) {
  if (!input || (input.native !== void 0 ? !input.native || input.bytes !== void 0 : !(input.bytes instanceof Uint8Array)))
    throw new ViatomError12("input");
  const source = createSource({
    ...input.source,
    ...input.native ? { deviceId: input.native.expectedDeviceId } : {}
  }), native = input.native ? snapshot(input.native, source) : null, name = input.native?.fileName, download = { ...input.native?.download };
  const body = input.bytes === void 0 ? void 0 : (() => {
    if (typeof SharedArrayBuffer !== "undefined" && input.bytes.buffer instanceof SharedArrayBuffer)
      throw new ViatomError12("input");
    if (input.bytes.length > maxBytes) throw new ViatomError12("capacity");
    return new Uint8Array(input.bytes);
  })();
  if (native) {
    encodeViatomFileName("oxy2", name);
    viatomBound(download.maxBytes ?? maxBytes, 1, 67108864);
    viatomBound(download.maxChunks ?? 8192, 1, 65536);
    viatomBound(download.timeoutMs ?? 12e4, 1, 36e5);
    if (download.onChunk !== void 0 && typeof download.onChunk !== "function")
      throw new ViatomError12("input");
  }
  return {
    source,
    async acquire(signal) {
      if (signal.aborted) throw new ViatomError12("aborted");
      if (!native) return { bytes: body, receipt: null };
      const c = open(native, source, signal);
      let file, metadata, failed = false, error;
      try {
        await c.ready;
        file = await c.readFile(name, {
          ...download,
          maxBytes: Math.min(download.maxBytes ?? maxBytes, maxBytes),
          signal
        });
        metadata = c.metadata();
      } catch (e) {
        failed = true;
        error = e;
      }
      const close = await c.close();
      if (failed) throw error;
      if (signal.aborted) throw new ViatomError12("aborted");
      if (close.forced || !close.linkClosed || close.fileReadClosed !== true)
        throw new ViatomError12("transport");
      const { bytes, ...rest } = file;
      return { bytes, receipt: { metadata, download: rest, close } };
    }
  };
}

// src/integrations/viatom/pf10aw1/recording-device.ts
function viatomPf10Aw1RecordingDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["oxygenSaturation", "heartRate", "profile"].includes(k) || v !== true
  ))
    throw new ViatomError13("input");
  const p = pf10Aw1RecordingPolicy(input), batch = viatomBound(input.batchRecords ?? 512, 1, 16384), a = prepareViatomFileAcquisition(
    input,
    p.maxBytes,
    (n, source) => snapshotPf10Aw1({ ...n, source }),
    (n, source, signal) => createViatomPf10Aw1({ ...n, source, signal })
  );
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (c) => {
          const metadata = c.profile();
          if (key === "profile")
            return { kind: "profile", source: a.source, metadata, done: true };
          const block = c.readBlock(batch);
          return {
            kind: "recording",
            source: a.source,
            metadata,
            block,
            done: block.done
          };
        },
        select: (r) => r.kind === "profile" ? r.metadata : r.block.count ? {
          values: key === "oxygenSaturation" ? r.block.oxygenSaturation : r.block.pulseRate,
          unit: key === "oxygenSaturation" ? "%" : "bpm",
          startIndex: r.block.start,
          clockBasis: "record-index",
          cadence: "not-established",
          validity: "not-specified"
        } : void 0
      }
    ])
  );
  return pullDevice({
    id: "viatom:pf10aw1-recording",
    transport: input.native ? a.source.transport : "file",
    routes,
    isDone: (r) => r.done,
    connect: async (_v, signal) => {
      const { bytes, receipt } = await a.acquire(signal), r = openViatomPf10Aw1Recording(bytes, p);
      return {
        ...r,
        get closed() {
          return r.closed;
        },
        acquisition: () => receipt ? structuredClone(receipt) : null
      };
    }
  });
}
export {
  ViatomError14 as ViatomError,
  createViatomPf10Aw1,
  createViatomPf10Aw1Decoder,
  decodeViatomPf10Aw1Config,
  decodeViatomPf10Aw1FileList,
  decodeViatomPf10Aw1Info,
  decodeViatomPf10Aw1Live,
  encodeViatomPf10Aw1Request,
  openViatomPf10Aw1Recording,
  viatomPf10Aw1Device,
  viatomPf10Aw1Gatt,
  viatomPf10Aw1Profiles,
  viatomPf10Aw1RecordingDevice
};
