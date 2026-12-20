// src/local/viatom/oxy-s2.ts
import { ViatomError as ViatomError25 } from "../viatom-types.js";

// src/integrations/viatom/oxy-s2/native.ts
import { viatomGatt as viatomGatt2 } from "../viatom-types.js";

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/oxy-auto/native.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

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
var dword = (b, o) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(o, true);
var badSpo2 = (n) => n === 0 || n === 127 || n === 255;
var badPulse = (n) => n === 0 || n === 255 || n === 511 || n === 65535;
function wave(bytes, start, withOffset) {
  const header = withOffset ? 6 : 2;
  if (bytes.length < start + header) throw new ViatomError2("format");
  const n = word(bytes, start + (withOffset ? 4 : 0));
  if (bytes.length !== start + header + n) throw new ViatomError2("format");
  const values = bytes.slice(start + header), marker = Uint8Array.from(values, (v) => v === 156 || v === 246 ? 1 : 0);
  return {
    values,
    marker,
    sourceOffset: withOffset ? dword(bytes, start) : void 0,
    unit: "native-count",
    sampleRateHz: null,
    raw: bytes.slice(start)
  };
}
function decodeViatomLive(family, command, input) {
  const raw = viatomBytes(input), d = raw;
  if (family === "oxy2") {
    if (command !== 4) throw new ViatomError2("unsupported");
    if (d.length < 20) throw new ViatomError2("format");
    return {
      family,
      command,
      spo2: d[6],
      pulseRate: word(d, 8),
      piRaw: d[7],
      spo2Invalid: badSpo2(d[6]),
      pulseInvalid: badPulse(word(d, 8)),
      piScale: 10,
      batteryState: d[12],
      batteryPercent: d[13],
      motion: d[11],
      sensor: d[5],
      runStatus: d[4],
      flags: d[10],
      reportedDuration: dword(d, 0),
      wave: d.length === 20 ? void 0 : wave(d, 20, true),
      raw
    };
  }
  if (family !== "oxy" || ![23, 27].includes(command))
    throw new ViatomError2("unsupported");
  if (d.length < 12) throw new ViatomError2("format");
  const pr = word(d, 1);
  if (command === 23)
    return {
      family,
      command,
      spo2: d[0],
      pulseRate: pr,
      spo2Invalid: badSpo2(d[0]),
      pulseInvalid: badPulse(pr),
      piRaw: d[10],
      piScale: 10,
      steps: dword(d, 3),
      batteryPercent: d[7],
      batteryState: d[8],
      motion: d[9],
      leadOn: !!(d[11] & 1),
      flags: d[11],
      raw
    };
  return {
    family,
    command,
    spo2: d[0],
    pulseRate: pr,
    spo2Invalid: badSpo2(d[0]),
    pulseInvalid: badPulse(pr),
    piRaw: d[5],
    piScale: 10,
    batteryPercent: d[3],
    batteryState: d[4],
    runStatus: d[6],
    wave: wave(d, 10, false),
    raw
  };
}
function decodeViatomInfo(family, input) {
  const raw = viatomBytes(input, 1, 8192);
  if (family === "oxy") {
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new ViatomError2("format");
    }
    const a = text.indexOf("{"), z = text.lastIndexOf("}");
    if (a < 0 || z < a || !/^[\s\x00]*$/.test(text.slice(0, a) + text.slice(z + 1)))
      throw new ViatomError2("format");
    let json;
    try {
      json = JSON.parse(text.slice(a, z + 1));
    } catch {
      throw new ViatomError2("format");
    }
    if (!json || typeof json !== "object" || Array.isArray(json))
      throw new ViatomError2("format");
    const known = {};
    for (const k of [
      "SN",
      "SoftwareVer",
      "HardwareVer",
      "BootloaderVer",
      "FileVer",
      "Model",
      "Region",
      "SPCPVer",
      "CurMode",
      "CurState",
      "BranchCode",
      "CurTIME",
      "CurBAT",
      "CurBatState",
      "FileList",
      "CurOxiThr",
      "OxiSwitch",
      "HRSwitch",
      "HRLowThr",
      "HRHighThr",
      "CurMotor",
      "LightingMode",
      "LightStr"
    ])
      if (Object.hasOwn(json, k)) {
        const v = json[k];
        if (typeof v !== "string" && typeof v !== "number")
          throw new ViatomError2("format");
        known[k] = v;
      }
    return { family, ...known, json, raw };
  }
  if (family !== "oxy2") throw new ViatomError2("format");
  return { family, ...readViatomInfo38(raw) };
}
function decodeViatomConfig(input) {
  const raw = viatomBytes(input, 40, 8192);
  return {
    switches: raw[0],
    spo2Threshold: raw[1],
    pulseLow: raw[2],
    pulseHigh: raw[3],
    motor: raw[4],
    buzzer: raw[5],
    displayMode: raw[6],
    brightness: raw[7],
    storageInterval: raw[8],
    utcOffsetTenthsRaw: raw[9],
    raw
  };
}
function decodeViatomBattery(input) {
  const raw = viatomBytes(input, 4, 8192);
  return { state: raw[0], percent: raw[1], millivolts: word(raw, 2), raw };
}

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
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError4, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";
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

// src/integrations/viatom/oxy-s3/codec.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";

// src/integrations/viatom/oxy-models/raw-ppg.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";
function decodeViatomRawPpg(input) {
  const raw = viatomBytes(input), base = {
    profile: "oxy-raw-ppg-sdk139",
    command: 28,
    raw
  };
  if (raw.length <= 10) return { ...base, kind: "acknowledgement" };
  return {
    ...base,
    kind: "samples",
    ...readViatomOpticalRows(raw),
    unit: "native-count",
    nominalSampleRateHz: 150,
    cadenceVerified: false,
    continuity: "not-established"
  };
}
function readViatomOpticalRows(raw) {
  if (raw.length < 2) throw new ViatomError5("format");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), count = view.getUint16(0, true);
  if (raw.length !== 2 + count * 9) throw new ViatomError5("format");
  const infrared = new Uint32Array(count), red = new Uint32Array(count), infraredSdkSigned = new Int32Array(infrared.buffer), redSdkSigned = new Int32Array(red.buffer), motion = new Uint8Array(count);
  for (let i = 0, p = 2; i < count; i++, p += 9) {
    infrared[i] = view.getUint32(p, true);
    red[i] = view.getUint32(p + 4, true);
    motion[i] = raw[p + 8];
  }
  return { count, infrared, red, infraredSdkSigned, redSdkSigned, motion };
}

// src/integrations/viatom/oxy-s3/codec.ts
function viatomS3StreamMask(s) {
  const keys = ["parameters", "wave", "ppg", "accelerometer"];
  if (!s || typeof s !== "object" || Array.isArray(s) || Object.keys(s).length !== 4 || !keys.every((k) => Object.hasOwn(s, k) && typeof s[k] === "boolean"))
    throw new ViatomError6("input");
  return keys.reduce((mask, k, i) => mask | (s[k] ? 1 << i : 0), 0);
}
function decodeViatomS3Info(input) {
  const raw = viatomBytes(input, 38), { projectId, ...fields } = readViatomInfo38(raw, "sdk-utf8");
  return {
    ...fields,
    family: "oxy-s3",
    headerProfile: "oxy-s3-info38-sdk139",
    serialLengthRaw: raw[37],
    reserved18To19: raw.subarray(18, 20),
    reserved33To36: raw.subarray(33, 37),
    extensions: raw.subarray(38 + fields.serialBytes.length)
  };
}
function decodeViatomS3Data(command, input) {
  const raw = viatomBytes(input), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), u32 = (p) => d.getUint32(p, true);
  if (command === 17) {
    if (raw.length < 15) throw new ViatomError6("format");
    const iv = raw[14];
    return {
      kind: "parameters",
      durationRaw: u32(0),
      durationSdkSigned: d.getInt32(0, true),
      runStatus: raw[4],
      sensorState: raw[5],
      spo2: raw[6],
      perfusionIndexRaw: raw[7],
      perfusionIndexPercent: raw[7] / 10,
      pulseRate: d.getUint16(8, true),
      flagsRaw: raw[10],
      flagBit0: raw[10] & 1,
      motion: raw[11],
      batteryState: raw[12],
      batteryPercent: raw[13],
      intervalFlagsRaw: iv,
      invalidIvState: iv & 3,
      spo2IvState: iv >> 2 & 3,
      hrIvState: iv >> 4 & 3,
      vectorIvState: iv >> 6,
      sleep: raw.length < 80 ? null : {
        startTimestampRaw: u32(28),
        endTimestampRaw: u32(32),
        awakeDurationRaw: u32(36),
        deepDurationRaw: u32(40),
        lightDurationRaw: u32(44),
        totalDurationRaw: u32(48),
        wakeCountRaw: raw[52],
        quietRaw: raw[68],
        sleepStateRaw: raw[69],
        clockBasis: "native-words",
        interpretation: "vendor-summary"
      },
      raw
    };
  }
  if (command === 18) {
    if (raw.length < 6) throw new ViatomError6("format");
    const count = d.getUint16(4, true);
    if (raw.length !== 6 + count) throw new ViatomError6("format");
    const values = raw.subarray(6), marker = new Uint8Array(count), sdkDisplayValues = new Uint8Array(count), sdkInvertedValues = new Int16Array(count);
    for (let i = 0; i < count; i++) {
      let value = values[i];
      marker[i] = value === 156 ? 1 : 0;
      if (value === 156 && count > 1)
        value = i === 0 ? values[1] : i === count - 1 ? values[i - 1] : Math.floor((values[i - 1] + values[i + 1]) / 2);
      sdkDisplayValues[i] = value;
      sdkInvertedValues[i] = 127 - value;
    }
    return {
      kind: "wave",
      sourceOffset: u32(0),
      offsetSdkSigned: d.getInt32(0, true),
      count,
      values,
      marker,
      sdkDisplayValues,
      sdkInvertedValues,
      unit: "native-count",
      sampleRateHz: null,
      continuity: "not-established",
      raw
    };
  }
  if (command === 19)
    return {
      kind: "ppg",
      ...readViatomOpticalRows(raw),
      unit: "native-count",
      nominalSampleRateHz: null,
      cadenceVerified: false,
      continuity: "not-established",
      raw
    };
  if (command === 20) {
    if (raw.length < 2) throw new ViatomError6("format");
    const count = d.getUint16(0, true);
    if (raw.length !== 2 + count * 6) throw new ViatomError6("format");
    const x = new Int16Array(count), y = new Int16Array(count), z = new Int16Array(count);
    for (let i = 0, p = 2; i < count; i++, p += 6) {
      x[i] = d.getInt16(p, true);
      y[i] = d.getInt16(p + 2, true);
      z[i] = d.getInt16(p + 4, true);
    }
    return {
      kind: "accelerometer",
      count,
      x,
      y,
      z,
      unit: "native-count",
      sampleRateHz: null,
      calibration: "not-established",
      raw
    };
  }
  throw new ViatomError6("unsupported");
}

// src/integrations/viatom/oxy-auto/native.ts
function snapshotViatomAutomatic(input, policy2) {
  if (!input || input.profile !== policy2.profile || input.model !== policy2.model || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || !["echo-request", "preserve"].includes(input.responseCounter))
    throw new ViatomError7("input");
  const max = viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535), expectedInfoPayload = viatomBytes(
    input.expectedInfoPayload,
    38,
    Math.min(max, 8192)
  );
  const known = decodeViatomS3Info(expectedInfoPayload);
  if (!known.serialBytes.length) throw new ViatomError7("input");
  if (input.streams !== void 0) viatomS3StreamMask(input.streams);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    streams: input.streams ? { ...input.streams } : void 0
  };
}
var equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
function dataBytes(d) {
  return d.raw.byteLength + (d.kind === "wave" ? d.count * 4 : d.kind === "ppg" ? d.count * 9 : d.kind === "accelerometer" ? d.count * 6 : 0);
}
function createViatomAutomatic(input, policy2, hooks) {
  const o = snapshotViatomAutomatic(input, policy2), known = decodeViatomS3Info(o.expectedInfoPayload), decoder = policy2.createDecoder?.(o.maxPayloadBytes) ?? createViatomDecoder(policy2.family, o.maxPayloadBytes), queue = createViatomQueue(o.maxBufferedFrames ?? 128), budget = o.maxBufferedBytes ?? 1048576;
  let info, infoResponse, lastAcknowledgedMask = null, retainedBytes = 0, received = 0, delivered = 0, discarded = 0, closing;
  const indexes = { parameters: 0, wave: 0, ppg: 0, accelerometer: 0 };
  const clear = () => {
    discarded += queue.clear();
    retainedBytes = 0;
  };
  const pin = (frame) => {
    const next = decodeViatomS3Info(frame.decodedPayload ?? frame.payload);
    if (next.hardware !== known.hardware || !equal(next.firmware, known.firmware) || !equal(next.bootloader, known.bootloader) || !equal(next.branchBytes, known.branchBytes) || next.fileVersion !== known.fileVersion || next.deviceType !== known.deviceType || !equal(next.protocolBytes, known.protocolBytes) || next.serialLengthRaw !== known.serialLengthRaw || !equal(next.serialBytes, known.serialBytes))
      throw new ViatomError7("ownership");
    info = {
      ...next,
      family: policy2.family,
      headerProfile: `${policy2.family}-info38-sdk139`
    };
    infoResponse = frame;
    return { data: structuredClone(info), frame: structuredClone(frame) };
  };
  const session = createViatomCommandSession({
    ...o,
    device: policy2.openLink ? void 0 : o.device,
    openLink: policy2.openLink ? (signal, fail) => policy2.openLink(o, signal, fail) : o.openLink,
    protocol: policy2.gatt,
    decoder,
    transformFrame: hooks?.transformFrame,
    frameBytes: hooks?.transformFrame ? (frame) => frame.raw.byteLength + frame.payload.byteLength : void 0,
    maxPendingFrames: hooks?.maxPendingFrames,
    maxPendingBytes: hooks?.maxPendingBytes,
    sensitiveCommands: hooks?.sensitiveCommands,
    dispose: hooks?.dispose,
    encode: (command, sequence, body) => hooks?.encode ? hooks.encode(command, sequence, body) : policy2.encode ? policy2.encode(command, sequence, body) : encodeViatomRequest(policy2.family, command, sequence, body),
    matches: (f, seq) => policy2.matches ? policy2.matches(f, seq, o.responseCounter) : o.responseCounter === "preserve" || f.sequence === seq,
    validate: (f) => {
      if (policy2.validate) {
        policy2.validate(f);
        return;
      }
      if (f.status !== 1)
        throw new ViatomError7(
          f.status === 242 ? "access-required" : "device",
          f.status
        );
    },
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![17, 18, 19, 20].includes(frame.command)) return false;
      const data = decodeViatomS3Data(
        frame.command,
        frame.decodedPayload ?? frame.payload
      ), bytes = frame.raw.byteLength + frame.payload.byteLength + (frame.decodedPayload?.byteLength ?? 0) + dataBytes(data);
      if (bytes > budget - retainedBytes) throw new ViatomError7("capacity");
      const startIndex = indexes[data.kind], count = data.kind === "parameters" ? 1 : data.count;
      queue.push({
        bytes,
        reading: {
          kind: policy2.family,
          source: o.source,
          data,
          frame,
          receivedTimeMs: frame.receivedTimeMs,
          index: received,
          startIndex,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
          clockBasis: "host-receipt"
        }
      });
      retainedBytes += bytes;
      received++;
      indexes[data.kind] += count;
      return true;
    },
    initialize: async (exchange) => {
      if (hooks?.initialize)
        await hooks.initialize(exchange, pin, {
          signal: session.signal,
          bounded: session.bounded,
          check: session.check
        });
      else
        pin(
          await exchange(
            policy2.infoCommand ?? 225,
            void 0,
            policy2.infoSequence
          )
        );
      if (o.streams !== void 0) {
        const mask = viatomS3StreamMask(o.streams);
        await exchange(16, Uint8Array.of(mask));
        lastAcknowledgedMask = mask;
      }
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  if (session.signal.aborted) clear();
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      session.check();
      if (!info || !infoResponse) throw new ViatomError7("busy");
      return {
        family: policy2.family,
        profile: o.profile,
        model: o.model,
        sdkModelId: policy2.sdkModelId,
        source: o.source,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        identity: "stable-info-fields",
        lastAcknowledgedMask,
        automaticClockSync: false,
        automaticPolling: false,
        nativeContinuity: "not-established"
      };
    },
    getInfo: () => session.operation(
      async () => pin(
        await session.exchange(
          policy2.infoCommand ?? 225,
          void 0,
          policy2.infoSequence
        )
      )
    ),
    setStreaming: (streams) => {
      let mask, snapshot;
      try {
        mask = viatomS3StreamMask(streams);
        snapshot = { ...streams };
      } catch (e) {
        return Promise.reject(e);
      }
      return session.operation(async () => {
        const frame = await session.exchange(16, Uint8Array.of(mask));
        lastAcknowledgedMask = mask;
        return { mask, streams: snapshot, frame };
      });
    },
    async read() {
      await session.ready;
      session.check();
      const slot = queue.shift();
      if (!slot) return null;
      retainedBytes -= slot.bytes;
      delivered++;
      return slot.reading;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      retainedBytes,
      receivedPushFrames: received,
      deliveredPushFrames: delivered,
      pendingBytes: decoder.bufferedBytes
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        discardedFrames: discarded,
        partialBytes
      }));
    }
  });
}

// src/integrations/viatom/oxy-s2/native.ts
var viatomS2Gatt = viatomGatt2.oxy2;
var viatomS2Policy = Object.freeze({
  profile: "oxy-s2-sdk139-plaintext",
  model: "BBSM S2",
  sdkModelId: 65,
  family: "oxy-s2",
  gatt: viatomS2Gatt
});
function createViatomS2(input) {
  return createViatomAutomatic(input, viatomS2Policy);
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

// src/integrations/viatom/oxy-auto/device.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";
function viatomAutomaticDevice(mapping, input, policy2, open) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "oxygenSaturation",
      "heartRate",
      "ppg",
      "accelerometer",
      "sleep",
      "activity",
      "events",
      "profile"
    ].includes(k) || v !== true && !(k === "ppg" && v === "raw-optical")
  ))
    throw new ViatomError8("input");
  const o = snapshotViatomAutomatic(input, policy2), selected = { ...mapping }, routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          kind: "profile",
          profile: c.metadata()
        } : c.read(),
        select: (r) => {
          if ("profile" in r) return r.profile;
          const d = r.data;
          if (k === "oxygenSaturation" || k === "heartRate") {
            if (d.kind !== "parameters") return;
            const oxy = k === "oxygenSaturation";
            return {
              values: oxy ? Uint8Array.of(d.spo2) : Uint16Array.of(d.pulseRate),
              unit: oxy ? "%" : "bpm",
              parameters: d,
              validity: "native-flags",
              clockBasis: "host-receipt"
            };
          }
          if (k === "ppg")
            return d.kind === (selected.ppg === "raw-optical" ? "ppg" : "wave") ? d : void 0;
          if (k === "accelerometer")
            return d.kind === "accelerometer" ? d : void 0;
          if (k === "sleep")
            return d.kind === "parameters" ? d.sleep ?? void 0 : void 0;
          if (k === "activity")
            return d.kind === "parameters" ? d : void 0;
          if (k === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: `viatom/${policy2.family}-message`,
                      value: r.frame.command
                    },
                    channel: d.kind
                  }
                ]
              },
              raw: [r],
              done: false
            };
        }
      }
    ])
  );
  return pullDevice({
    id: `viatom:${policy2.family}`,
    transport: o.source.transport,
    routes,
    connect: (_input, signal) => open ? open(o, signal) : createViatomAutomatic({ ...o, signal }, policy2),
    maxSkippedReadings: 4096
  });
}

// src/integrations/viatom/oxy-s2/device.ts
function viatomS2Device(mapping, input) {
  return viatomAutomaticDevice(mapping, input, viatomS2Policy);
}

// src/integrations/viatom/oxy-file.ts
import {
  ViatomError as ViatomError18
} from "../viatom-types.js";

// src/integrations/viatom/classic-binding.ts
import {
  ViatomError as ViatomError10
} from "../viatom-types.js";

// src/integrations/viatom/identity.ts
import {
  ViatomError as ViatomError9
} from "../viatom-types.js";
function snapshotViatomIdentity(value, family) {
  if (value === void 0) return;
  const valid = (v) => typeof v === "string" ? v.length > 0 && v.length <= 256 : typeof v === "number" && Number.isFinite(v);
  if (family !== "oxy" || !value || typeof value !== "object" || Array.isArray(value) || !["SN", "SoftwareVer", "HardwareVer"].every(
    (k) => Object.hasOwn(value, k)
  ) || Object.keys(value).some(
    (k) => !["SN", "SoftwareVer", "HardwareVer", "BranchCode", "Model"].includes(
      k
    )
  ) || ![value.SN, value.SoftwareVer, value.HardwareVer].every(valid) || [value.BranchCode, value.Model].some((v) => v !== void 0 && !valid(v)))
    throw new ViatomError9("input");
  return { ...value };
}
function pinViatomInfo(info, serial, pins) {
  if (serial !== void 0 && String(info.family === "oxy" ? info.SN : info.serial) !== String(serial))
    throw new ViatomError9("ownership");
  if (!pins) return;
  if (info.family !== "oxy") throw new ViatomError9("ownership");
  for (const key of [
    "SN",
    "SoftwareVer",
    "HardwareVer",
    "BranchCode",
    "Model"
  ])
    if (pins[key] !== void 0 && info[key] !== pins[key])
      throw new ViatomError9("ownership");
}

// src/integrations/viatom/classic-binding.ts
function snapshotViatomClassicBinding(input) {
  if (!input || [
    "family",
    "expectedSerial",
    "hid",
    "fileAccess",
    "expectedInfoPayload"
  ].some((k) => Object.hasOwn(input, k)) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || input.waveform !== void 0 && typeof input.waveform !== "boolean")
    throw new ViatomError10("input");
  const expectedInfo = snapshotViatomIdentity(input.expectedInfo, "oxy");
  if (!expectedInfo) throw new ViatomError10("input");
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.writePauseMs ?? 20, 0, 1e3);
  return {
    ...input,
    expectedInfo,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}

// src/integrations/viatom/a5-binding.ts
import { ViatomError as ViatomError13 } from "../viatom-types.js";

// src/integrations/viatom/auth.ts
import {
  ViatomError as ViatomError11
} from "../viatom-types.js";
var viatomEncryptedReplyCommands = Object.freeze([
  0,
  4,
  5,
  225,
  228,
  241,
  242,
  243
]);
var salt = Uint8Array.of(
  194,
  167,
  207,
  80,
  218,
  254,
  216,
  133,
  168,
  248,
  247,
  234,
  196,
  67,
  53,
  243
);
function validateViatomTransport(input, deviceId) {
  if (!input || input.deviceId !== deviceId || input.notificationMode !== "notification")
    throw new ViatomError11("input");
  viatomBound(input.attMtu, 247, 517);
  return { deviceId, attMtu: input.attMtu, notificationMode: "notification" };
}
function encodeViatomOxy2Auth(unixSeconds, serialPrefix = "0000", encoding = "sdk-bit-shifts") {
  viatomBound(unixSeconds, 0, 4294967295);
  if (typeof serialPrefix !== "string" || !/^[\x20-\x7e]{4}$/.test(serialPrefix) || !["sdk-bit-shifts", "desktop-u32le"].includes(encoding))
    throw new ViatomError11("input");
  const out = new Uint8Array(16);
  for (let i = 0; i < 8; i++) out[i] = salt[i * 2];
  for (let i = 0; i < 4; i++) {
    out[8 + i] = serialPrefix.charCodeAt(i);
    out[12 + i] = unixSeconds >>> (encoding === "desktop-u32le" ? 8 * i : i) & 255;
  }
  for (let i = 0; i < 16; i++) out[i] ^= salt[i];
  return out;
}
function decodeViatomOxy2KeyReply(input) {
  const raw = viatomBytes(input, 20, 256);
  try {
    if ((raw[0] ^ salt[0]) !== 1 || (raw[1] ^ salt[1]) !== 16)
      throw new ViatomError11("access-required");
    return Uint8Array.from(
      { length: 16 },
      (_, i) => raw[4 + i] ^ salt[(4 + i) % 16]
    );
  } finally {
    raw.fill(0);
  }
}
function isViatomKeyAccess(a) {
  return a?.mode === "oxy2-ble-key-reply" || a?.mode === "oxy2-hid-key-reply";
}
function snapshotViatomAccess(a) {
  if (!a) return;
  if (isViatomKeyAccess(a) && (!Array.isArray(a.expectedFirmware) || a.expectedFirmware.length !== 4 || a.encryptedReplyCommands !== void 0 && (!Array.isArray(a.encryptedReplyCommands) || a.encryptedReplyCommands.length > viatomEncryptedReplyCommands.length)))
    throw new ViatomError11("input");
  if (a.mode === "t8520-no-reply" || a.mode === "oxy2-ble-key-reply")
    return {
      ...a,
      transport: typeof a.transport === "function" ? a.transport : { ...a.transport },
      ...isViatomKeyAccess(a) ? {
        expectedFirmware: [...a.expectedFirmware],
        encryptedReplyCommands: a.encryptedReplyCommands ? [...a.encryptedReplyCommands] : void 0
      } : {}
    };
  if (isViatomKeyAccess(a))
    return {
      ...a,
      expectedFirmware: [...a.expectedFirmware],
      encryptedReplyCommands: a.encryptedReplyCommands ? [...a.encryptedReplyCommands] : void 0
    };
  return { ...a };
}

// src/integrations/viatom/binary-identity.ts
import { ViatomError as ViatomError12 } from "../viatom-types.js";
function snapshotViatomBinaryIdentity(input, family) {
  if (input === void 0) return;
  if (family !== "oxy2") throw new ViatomError12("input");
  const raw = viatomBytes(input, 38, 8192), known = decodeViatomInfo("oxy2", raw);
  if (known.family !== "oxy2" || !known.serialBytes.length)
    throw new ViatomError12("input");
  return raw;
}
function pinViatomBinaryInfo(info, payload) {
  if (!payload) return;
  const known = decodeViatomInfo("oxy2", payload);
  if (info.family !== "oxy2" || known.family !== "oxy2")
    throw new ViatomError12("ownership");
  const equal2 = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  if (info.hardware !== known.hardware || !equal2(info.firmware, known.firmware) || !equal2(info.bootloader, known.bootloader) || !equal2(info.branchBytes, known.branchBytes) || info.fileVersion !== known.fileVersion || info.deviceType !== known.deviceType || !equal2(info.protocolBytes, known.protocolBytes) || !equal2(info.serialBytes, known.serialBytes))
    throw new ViatomError12("ownership");
}

// src/integrations/viatom/a5-binding.ts
function snapshotViatomA5Binding(input) {
  if (!input || ["family", "expectedSerial", "expectedInfo", "hid", "waveform"].some(
    (k) => Object.hasOwn(input, k)
  ) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError13("input");
  const expectedInfoPayload = snapshotViatomBinaryIdentity(
    input.expectedInfoPayload,
    "oxy2"
  );
  if (!expectedInfoPayload) throw new ViatomError13("input");
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    fileAccess: snapshotViatomAccess(input.fileAccess)
  };
}

// src/integrations/viatom/cipher-owner.ts
import {
  ViatomError as ViatomError14
} from "../viatom-types.js";
import { viatomCipherOwners as owners2 } from "../viatom-ownership.js";
function createViatomCipherOwner(context) {
  let provider, receipt = null, stopped = false, opening = false, closing;
  let tail = Promise.resolve();
  const pending = /* @__PURE__ */ new Set();
  function run(method, bytes) {
    if (stopped) return Promise.reject(new ViatomError14("closed"));
    const work = tail.then(() => {
      if (stopped || context.signal.aborted || !provider || provider.closed)
        throw new ViatomError14("closed");
      return provider[method](bytes);
    });
    tail = work.then(
      () => {
      },
      () => {
      }
    );
    pending.add(work);
    void work.finally(() => pending.delete(work)).catch(() => {
    });
    return work;
  }
  function close() {
    stopped = true;
    if (!provider) return Promise.resolve();
    const candidate = provider;
    return closing ??= Promise.resolve().then(() => candidate.close()).then(
      async () => {
        await Promise.allSettled([...pending]);
        receipt = true;
        owners2.delete(candidate);
        provider = void 0;
      },
      () => {
        receipt = false;
      }
    );
  }
  return {
    get provider() {
      return provider;
    },
    get closedReceipt() {
      return receipt;
    },
    close,
    encrypt: (bytes) => run("encrypt", bytes),
    decrypt: (bytes) => run("decrypt", bytes),
    async open(material, factory) {
      if (opening || provider || stopped || context.signal.aborted) {
        material.fill(0);
        throw new ViatomError14("closed");
      }
      opening = true;
      receipt = false;
      let candidate;
      try {
        candidate = await factory(material, context);
      } finally {
        material.fill(0);
      }
      if (!candidate || typeof candidate !== "object")
        throw new ViatomError14("input");
      if (owners2.has(candidate) || candidate.closed)
        throw new ViatomError14("ownership");
      owners2.add(candidate);
      provider = candidate;
      if (candidate.algorithm !== "aes-128-ecb-pkcs7" || typeof candidate.encrypt !== "function" || typeof candidate.decrypt !== "function" || typeof candidate.close !== "function")
        throw new ViatomError14("input");
      if (stopped || context.signal.aborted) {
        await close();
        throw new ViatomError14("closed");
      }
    }
  };
}

// src/integrations/viatom/oxy2-models/raw-ppg.ts
function decodeViatomOxy2Ppg(input) {
  const raw = viatomBytes(input);
  return {
    kind: "samples",
    profile: "oxy2-raw-ppg-sdk139",
    command: 5,
    ...readViatomOpticalRows(raw),
    unit: "native-count",
    nominalSampleRateHz: null,
    cadenceVerified: false,
    continuity: "not-established",
    raw
  };
}

// src/integrations/viatom/client.ts
import { viatomLinkOwners as owners3 } from "../viatom-ownership.js";
import {
  openCommandGatt as openCommandGatt2
} from "../command-gatt.js";
import {
  ViatomError as ViatomError17,
  viatomGatt as viatomGatt3
} from "../viatom-types.js";

// src/local/ports.ts
var BytePortError = class extends Error {
  constructor(code) {
    super(`Local byte transport: ${code}`);
    this.code = code;
    this.name = "BytePortError";
  }
  code;
};
var integer = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new BytePortError("input");
  return value;
};
var ownership = /* @__PURE__ */ new WeakSet();
function ownedBytes(input, max) {
  if (!(input instanceof Uint8Array) || input.byteLength > max || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new BytePortError("input");
  return new Uint8Array(input);
}
function lifetime(device, options, onClose) {
  options = { ...options };
  const timeout = integer(options.timeoutMs ?? 3e4, 1, 3e5), closeTimeout = integer(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxPacketBytes = integer(options.maxPacketBytes ?? 65536, 1, 16 * 1024 ** 2);
  if (!device || typeof device.open !== "function" || typeof device.close !== "function") throw new BytePortError("input");
  if (options.signal?.aborted) throw new BytePortError("aborted");
  if (device.opened || ownership.has(device)) throw new BytePortError("ownership");
  ownership.add(device);
  let closed = false, reason, closing, opening, stop;
  const pending = /* @__PURE__ */ new Set();
  const cancelCalls = /* @__PURE__ */ new Set();
  const track = (promise) => {
    pending.add(promise);
    void promise.finally(() => pending.delete(promise)).catch(() => {
    });
    return promise;
  };
  function close(error = new BytePortError("closed")) {
    if (closing) return closing;
    let finishClose;
    closing = new Promise((resolve) => {
      finishClose = resolve;
    });
    closed = true;
    reason = error;
    options.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancelCalls]) cancel(error);
    try {
      onClose();
    } catch {
    }
    stop = Promise.resolve().then(() => device.close()).catch(() => {
    });
    const settled = (async () => {
      await opening.catch(() => {
      });
      await Promise.allSettled([...pending]);
      await stop;
      try {
        if (device.opened) await device.close();
        if (device.opened) return false;
      } catch {
        return false;
      }
      ownership.delete(device);
      return true;
    })();
    const timer = setTimeout(() => finishClose({ forced: true }), closeTimeout);
    void settled.then((ok) => {
      clearTimeout(timer);
      finishClose({ forced: !ok });
    });
    return closing;
  }
  const aborted = () => {
    void close(new BytePortError("aborted"));
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  opening = track(Promise.resolve().then(() => {
    if (closed) throw reason;
    return device.open();
  }));
  async function call(operation, signal, deadlineMs = timeout) {
    if (closed) throw reason;
    if (signal?.aborted) {
      void close(new BytePortError("aborted"));
      throw new BytePortError("aborted");
    }
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        cancelCalls.delete(cancel);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = (error) => finish(error);
      cancelCalls.add(cancel);
      const abort = () => {
        const error = new BytePortError("aborted");
        void close(error);
        finish(error);
      };
      const timer = deadlineMs === null ? void 0 : setTimeout(() => {
        const error = new BytePortError("deadline");
        void close(error);
        finish(error);
      }, deadlineMs);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) {
        abort();
        return;
      }
      track(Promise.resolve().then(() => {
        if (closed) throw reason;
        return operation();
      })).then((value) => finish(closed ? reason : void 0, value), (failure) => {
        const error = closed ? reason : failure instanceof BytePortError ? failure : new BytePortError("transport");
        void close(error);
        finish(error);
      });
    });
  }
  const ready = call(() => opening);
  void ready.catch(() => {
  });
  return { get closed() {
    return closed;
  }, get reason() {
    return reason ?? new BytePortError("closed");
  }, ready, call, close, maxPacketBytes };
}
function openHidPort(device, options = {}) {
  options = { ...options };
  const maxReports = integer(options.maxQueuedReports ?? 64, 1, 4096), maxBytes = integer(options.maxQueuedBytes ?? 1024 ** 2, 1, 64 * 1024 ** 2);
  const readTimeout = options.readTimeoutMs === null ? null : options.readTimeoutMs === void 0 ? options.timeoutMs ?? 3e4 : integer(options.readTimeoutMs, 1, 3e5);
  const ring = new Array(maxReports);
  let head = 0, size = 0, queuedBytes = 0, reading = false, writing = false, pending;
  const state = lifetime(device, options, () => {
    device.removeEventListener("inputreport", listener);
    ring.fill(void 0);
    size = queuedBytes = 0;
    pending?.reject(state.reason);
    pending = void 0;
    if (state.reason.code !== "closed") try {
      options.onError?.(state.reason);
    } catch {
    }
  });
  const listener = (event) => {
    if (state.closed) return;
    try {
      const report = event;
      integer(report.reportId, 0, 255);
      if (!(report.data instanceof DataView) || report.data.byteLength > state.maxPacketBytes) throw new BytePortError("capacity");
      const bytes = new Uint8Array(new Uint8Array(report.data.buffer, report.data.byteOffset, report.data.byteLength)), packet = { transport: "hid", bytes, reportId: report.reportId, receivedTimeMs: Date.now() };
      if (pending) {
        const request = pending;
        pending = void 0;
        request.resolve(packet);
        return;
      }
      if (size >= maxReports || queuedBytes + bytes.length > maxBytes) throw new BytePortError("capacity");
      ring[(head + size) % maxReports] = packet;
      size++;
      queuedBytes += bytes.length;
    } catch (error) {
      void state.close(error instanceof BytePortError ? error : new BytePortError("transport"));
    }
  };
  try {
    device.addEventListener("inputreport", listener);
  } catch {
    void state.close(new BytePortError("transport"));
    throw new BytePortError("transport");
  }
  return {
    get closed() {
      return state.closed;
    },
    get error() {
      return state.closed ? state.reason : void 0;
    },
    ready: state.ready,
    close: () => state.close(),
    async read({ signal } = {}) {
      if (reading) throw new BytePortError("busy");
      if (state.closed) throw state.reason;
      reading = true;
      try {
        return await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          if (size) {
            const packet = ring[head];
            ring[head] = void 0;
            head = (head + 1) % maxReports;
            size--;
            queuedBytes -= packet.bytes.length;
            return packet;
          }
          return new Promise((resolve, reject) => {
            pending = { resolve, reject };
          });
        }, signal, readTimeout);
      } finally {
        reading = false;
      }
    },
    async write(bytes, { reportId, signal }) {
      integer(reportId, 0, 255);
      const snapshot = ownedBytes(bytes, state.maxPacketBytes);
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          await device.sendReport(reportId, snapshot);
        }, signal);
      } finally {
        writing = false;
      }
    },
    async writeFeature(bytes, { reportId, signal }) {
      integer(reportId, 0, 255);
      if (!device.sendFeatureReport) throw new BytePortError("input");
      const snapshot = ownedBytes(bytes, state.maxPacketBytes);
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          await device.sendFeatureReport(reportId, snapshot);
        }, signal);
      } finally {
        writing = false;
      }
    },
    async readFeature(reportId, { signal } = {}) {
      integer(reportId, 0, 255);
      if (!device.receiveFeatureReport) throw new BytePortError("input");
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        return await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          const view = await device.receiveFeatureReport(reportId);
          if (!(view instanceof DataView) || view.byteLength > state.maxPacketBytes) throw new BytePortError("capacity");
          return new Uint8Array(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
        }, signal);
      } finally {
        writing = false;
      }
    }
  };
}

// src/integrations/viatom/hid.ts
import {
  ViatomError as ViatomError15,
  viatomHid
} from "../viatom-types.js";
function decodeViatomHidReport(input, reportId = 0) {
  if (reportId !== 0) throw new ViatomError15("unsupported");
  if (input?.length !== 64) throw new ViatomError15("format");
  const raw = viatomBytes(input, 64, 64), n = raw[0];
  if (n < 1 || n > 63 || raw.subarray(n + 1).some((b) => b !== 0))
    throw new ViatomError15("format");
  return { raw, bytes: raw.slice(1, n + 1) };
}
function encodeViatomHidReport(input) {
  const bytes = viatomBytes(input, 1, 63), raw = new Uint8Array(64);
  raw[0] = bytes.length;
  raw.set(bytes, 1);
  return raw;
}
function validateViatomHid(s, id) {
  const d = s?.device;
  if (!d || s.id !== id || typeof s.id !== "string" || !s.id.length || s.id.length > 256)
    throw new ViatomError15("ownership");
  if (d.vendorId !== viatomHid.vendorId || d.productId !== viatomHid.productId)
    throw new ViatomError15("unsupported");
  if (typeof d.open !== "function" || typeof d.close !== "function" || typeof d.sendReport !== "function" || typeof d.addEventListener !== "function" || typeof d.removeEventListener !== "function")
    throw new ViatomError15("input");
  if (d.collections !== void 0) {
    let count = 0, input = false, output = false;
    const visit = (nodes, depth) => {
      if (!Array.isArray(nodes) || depth > 8 || nodes.length > 64)
        throw new ViatomError15("capacity");
      for (const c of nodes) {
        if (!c || ++count > 64) throw new ViatomError15("capacity");
        for (const direction of ["inputReports", "outputReports"]) {
          const reports = c[direction] ?? [];
          if (!Array.isArray(reports) || reports.length > 64)
            throw new ViatomError15("capacity");
          for (const r of reports) {
            if (!r || r.reportId !== 0 || !Array.isArray(r.items) || r.items.length > 128)
              throw new ViatomError15("unsupported");
            let bits = 0;
            for (const item of r.items) {
              if (!item) throw new ViatomError15("input");
              bits += viatomBound(item.reportSize, 1, 65535) * viatomBound(item.reportCount, 1, 65535);
            }
            if (bits !== 512) throw new ViatomError15("unsupported");
            if (direction === "inputReports") input = true;
            else output = true;
          }
        }
        if (c.children) visit(c.children, depth + 1);
      }
    };
    visit(d.collections, 0);
    if (!input || !output) throw new ViatomError15("unsupported");
  }
  return { kind: "hid", deviceId: id, ...viatomHid };
}
function openViatomHidLink(selection, expectedDeviceId, options = {}) {
  const s = { ...selection }, o = { ...options }, identity = validateViatomHid(s, expectedDeviceId), timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), queue = viatomBound(s.maxQueuedReports ?? 64, 1, 4096);
  if (s.onReport !== void 0 && typeof s.onReport !== "function")
    throw new ViatomError15("input");
  if (o.signal?.aborted) throw new ViatomError15("aborted");
  const life = new AbortController();
  let closed = false, subscribed = false, writing = false, closing, receive;
  let reason, receivedReports = 0, writtenReports = 0, receivedBytes = 0, writtenBytes = 0;
  const normalize = (e) => e instanceof ViatomError15 ? e : e instanceof BytePortError ? new ViatomError15(e.code) : new ViatomError15("transport");
  let port;
  try {
    port = openHidPort(s.device, {
      signal: life.signal,
      timeoutMs: timeout,
      closeTimeoutMs: closeTimeout,
      maxQueuedReports: queue,
      maxQueuedBytes: queue * 64,
      maxPacketBytes: 64,
      readTimeoutMs: null,
      onError: (failure) => fault(failure)
    });
  } catch (e) {
    throw normalize(e);
  }
  const events = s.events ?? (typeof navigator === "undefined" ? void 0 : navigator.hid);
  const abort = () => {
    reason ??= new ViatomError15("aborted");
    void close();
  };
  const lost = (event) => {
    if (event.device === s.device)
      fault(new ViatomError15("closed"));
  };
  function check() {
    if (closed || port.closed)
      throw reason ?? (port.error ? normalize(port.error) : new ViatomError15("closed"));
  }
  function fault(e) {
    if (closed) return;
    reason ??= normalize(e);
    try {
      o.onError?.(reason);
    } catch {
    }
    void close();
  }
  const calls = /* @__PURE__ */ new Set();
  async function bounded2(fn) {
    check();
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        calls.delete(cancel);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = (e) => finish(e), timer = setTimeout(() => {
        const e = new ViatomError15("deadline");
        finish(e);
        fault(e);
      }, timeout);
      calls.add(cancel);
      void Promise.resolve().then(() => {
        check();
        return fn();
      }).then(
        (value) => {
          try {
            check();
            finish(void 0, value);
          } catch (e) {
            finish(normalize(e));
          }
        },
        (e) => {
          const failure = normalize(e);
          finish(failure);
          fault(failure);
        }
      );
    });
  }
  async function observe(report) {
    if (s.onReport)
      await bounded2(async () => {
        await s.onReport({
          ...report,
          raw: report.raw.slice(),
          bytes: report.bytes.slice()
        });
      });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    try {
      events?.removeEventListener("disconnect", lost);
    } catch {
    }
    for (const cancel of [...calls])
      cancel(reason ?? new ViatomError15("closed"));
    life.abort();
    return closing = port.close().catch(() => ({ forced: true }));
  }
  try {
    o.signal?.addEventListener("abort", abort, { once: true });
    events?.addEventListener("disconnect", lost);
  } catch {
    void close();
    throw new ViatomError15("transport");
  }
  const ready = port.ready.catch((e) => {
    fault(e);
    throw normalize(e);
  });
  void ready.catch(() => {
  });
  return {
    id: expectedDeviceId,
    maxWriteBytes: 63,
    ready,
    get closed() {
      return closed || port.closed;
    },
    close,
    identity: () => ({ ...identity }),
    stats: () => ({
      receivedReports,
      writtenReports,
      receivedBytes,
      writtenBytes
    }),
    async subscribe(fn) {
      await ready;
      check();
      if (subscribed) throw new ViatomError15("busy");
      if (typeof fn !== "function") throw new ViatomError15("input");
      subscribed = true;
      receive = fn;
      void (async () => {
        while (!closed) {
          const packet = await port.read({ signal: life.signal });
          check();
          const decoded = decodeViatomHidReport(packet.bytes, packet.reportId);
          receivedReports++;
          receivedBytes += decoded.bytes.length;
          await observe({
            direction: "received",
            reportId: 0,
            ...decoded,
            hostTimeMs: packet.receivedTimeMs
          });
          check();
          receive(decoded.bytes, packet.receivedTimeMs);
        }
      })().catch((e) => {
        if (!closed) fault(e);
      });
    },
    async write(input) {
      check();
      if (writing) throw new ViatomError15("busy");
      const raw = encodeViatomHidReport(input), bytes = raw.slice(1, raw[0] + 1);
      writing = true;
      try {
        await bounded2(async () => {
          await port.write(raw, { reportId: 0, signal: life.signal });
          writtenReports++;
          writtenBytes += bytes.length;
          await observe({
            direction: "written",
            reportId: 0,
            raw,
            bytes,
            hostTimeMs: Date.now()
          });
        });
      } finally {
        writing = false;
      }
    },
    async read() {
      throw new ViatomError15("unsupported");
    }
  };
}

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError16
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError16("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}
function decodeViatomFileList(family, input) {
  if (family === "oxy") {
    if (typeof input !== "string" || input.length > 8192)
      throw new ViatomError16("format");
    let text = input.trim();
    if (text.startsWith("[")) {
      if (!text.endsWith("]")) throw new ViatomError16("format");
      text = text.slice(1, -1).trim();
    } else if (text.endsWith("]")) throw new ViatomError16("format");
    if (!text) return [];
    const names = text.split(",");
    if (names.length > 255) throw new ViatomError16("capacity");
    return names.map((n, index) => {
      const name = n.trim();
      try {
        encodeViatomFileName("oxy", name);
      } catch {
        throw new ViatomError16("format");
      }
      return { name, index, size: null };
    });
  }
  if (family !== "oxy2" || typeof input === "string")
    throw new ViatomError16("input");
  const bytes = viatomBytes(input, 1, 4081), count = bytes[0];
  if (bytes.length !== 1 + 16 * count) throw new ViatomError16("format");
  return Array.from({ length: count }, (_, index) => {
    const rawName = bytes.slice(1 + 16 * index, 17 + 16 * index), zero = rawName.indexOf(0), end = zero < 0 ? 16 : zero;
    if (rawName.subarray(end).some((b) => b !== 0))
      throw new ViatomError16("format");
    const chars = rawName.subarray(0, end);
    if (chars.some((b) => b > 127)) throw new ViatomError16("format");
    const name = new TextDecoder().decode(chars);
    try {
      encodeViatomFileName("oxy2", name);
    } catch {
      throw new ViatomError16("format");
    }
    return { name, index, size: null, rawName };
  });
}

// src/integrations/viatom/client.ts
var bodyOf = (frame) => frame.decodedPayload ?? frame.payload;
function createViatom(input) {
  return createViatomDemandSession(input);
}
function createViatomDemandSession(input, bindings = {}) {
  const configuration = bindings.configuration ?? decodeViatomConfig, parameters = bindings.parameters, decodeLiveBinding = bindings.live ?? decodeViatomLive;
  const o = {
    ...input,
    hid: input.hid ? { ...input.hid } : void 0,
    source: createSource({
      ...input.source,
      deviceId: input.expectedDeviceId
    }),
    fileAccess: snapshotViatomAccess(input.fileAccess),
    expectedInfo: snapshotViatomIdentity(input.expectedInfo, input.family),
    expectedInfoPayload: snapshotViatomBinaryIdentity(
      input.expectedInfoPayload,
      input.family
    )
  }, timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(
    o.writePauseMs ?? (o.family === "oxy" ? 20 : 0),
    0,
    1e3
  ), decoder = createViatomDecoder(o.family, o.maxPayloadBytes);
  if (!["oxy", "oxy2"].includes(o.family) || typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId.length || o.expectedDeviceId.length > 256 || [o.device, o.hid, o.openLink].filter(Boolean).length !== 1 || o.expectedSerial !== void 0 && (!["string", "number"].includes(typeof o.expectedSerial) || !String(o.expectedSerial).length || String(o.expectedSerial).length > 256 || typeof o.expectedSerial === "number" && !Number.isFinite(o.expectedSerial)))
    throw new ViatomError17("input");
  if (o.hid) {
    if (o.family !== "oxy2") throw new ViatomError17("unsupported");
    validateViatomHid(o.hid, o.expectedDeviceId);
  }
  if (o.fileAccess) {
    if (o.family !== "oxy2") throw new ViatomError17("input");
    if (o.fileAccess.mode === "host-prepared-plaintext")
      viatomBound(o.fileAccess.maxChunkBytes, 1, 512);
    else if (o.fileAccess.mode === "t8520-no-reply" || o.fileAccess.mode === "o2rings-hid-no-reply") {
      const a = o.fileAccess;
      if (!(a.mode === "t8520-no-reply" ? ["2D010001", "2D010002"] : ["2D010001"]).includes(a.expectedBranch) || (a.mode === "t8520-no-reply" ? !!o.hid : !o.hid) || a.autoRtSwitch !== 0 || a.clearFileReadState !== void 0 && typeof a.clearFileReadState !== "boolean")
        throw new ViatomError17("input");
      if (a.mode === "t8520-no-reply" && typeof a.transport !== "function")
        validateViatomTransport(a.transport, o.expectedDeviceId);
      viatomBound(a.quietMs ?? 1e3, 100, 5e3);
      encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1e3),
        a.serialPrefix,
        a.mode === "o2rings-hid-no-reply" ? "desktop-u32le" : "sdk-bit-shifts"
      ).fill(0);
    } else if (isViatomKeyAccess(o.fileAccess)) {
      const a = o.fileAccess;
      if (typeof a.expectedBranch !== "string" || !/^[\x20-\x7e]{8}$/.test(a.expectedBranch) || a.expectedFirmware.some(
        (v) => !Number.isInteger(v) || v < 0 || v > 255
      ) || typeof a.createCipher !== "function" || a.autoRtSwitch !== 0 || (a.mode === "oxy2-hid-key-reply" ? !o.hid : !!o.hid) || !["sdk-bit-shifts", "desktop-u32le"].includes(a.authEncoding) || a.clearFileReadState !== void 0 && typeof a.clearFileReadState !== "boolean")
        throw new ViatomError17("input");
      if (a.mode === "oxy2-ble-key-reply" && typeof a.transport !== "function")
        validateViatomTransport(a.transport, o.expectedDeviceId);
      viatomBound(a.authTimeoutMs ?? 1e3, 1, 1e4);
      if (a.encryptedReplyCommands && (new Set(a.encryptedReplyCommands).size !== a.encryptedReplyCommands.length || a.encryptedReplyCommands.some(
        (c) => !viatomEncryptedReplyCommands.includes(c)
      )))
        throw new ViatomError17("input");
      encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1e3),
        a.serialPrefix,
        a.authEncoding
      ).fill(0);
    } else throw new ViatomError17("input");
  }
  if (o.signal?.aborted) throw new ViatomError17("aborted");
  const life = new AbortController(), pending = /* @__PURE__ */ new Set();
  let link, owned = false, closed = false, busy = false, live = true, readyDone = false, info, closing, sequence = 0, polls = 0, rawPpgSamples = 0, frames = 0, ignored = 0;
  let failure;
  let infoResponse;
  const cipherOwner = createViatomCipherOwner({
    signal: life.signal,
    maxPayloadBytes: o.maxPayloadBytes ?? 8192
  });
  const encryptedReplies = new Set(
    isViatomKeyAccess(o.fileAccess) ? o.fileAccess.encryptedReplyCommands ?? viatomEncryptedReplyCommands : []
  );
  let hidLink;
  let authGuard = false, authAttempted = false, autoRtSwitch = "not-written", preparation;
  let fileState = "none";
  let request;
  const check = () => {
    if (closed || !live)
      throw new ViatomError17(o.signal?.aborted ? "aborted" : "closed");
  };
  const normalize = (e) => e instanceof ViatomError17 ? e : new ViatomError17("transport");
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError17("transport");
    request?.reject(failure);
    void close();
  };
  async function bounded2(fn, ms = timeout) {
    check();
    let timer;
    let cancelled;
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
            failure ??= new ViatomError17("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError17(o.signal?.aborted ? "aborted" : "closed")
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
  function receive(bytes, receivedTimeMs = Date.now()) {
    if (closed) return;
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError17("input");
      for (const f of decoder.push(bytes)) {
        frames++;
        if (authAttempted && f.command === 255 && !(isViatomKeyAccess(o.fileAccess) && request?.command === 255)) {
          f.payload.fill(0);
          f.raw.fill(0);
          throw new ViatomError17("access-required", f.status);
        }
        if (authGuard) throw new ViatomError17("ownership");
        const r = request;
        if (!r) {
          if (++ignored > 64) throw new ViatomError17("capacity");
          continue;
        }
        if (f.sequence !== r.sequence || o.family === "oxy2" && f.command !== r.command)
          throw new ViatomError17("ownership");
        if (f.status !== (o.family === "oxy" ? 0 : 1))
          throw new ViatomError17(
            f.status === 242 ? "access-required" : "device",
            f.status
          );
        request = void 0;
        r.resolve({ ...f, receivedTimeMs });
      }
    } catch (e) {
      fail(e);
    }
  }
  async function writeFrame(bytes, sensitive = false) {
    const limit = Math.min(o.hid ? 63 : 20, link.maxWriteBytes);
    for (let p = 0; p < bytes.length; p += limit) {
      check();
      const part = bytes.slice(p, p + limit);
      try {
        await track(link.write(part));
      } finally {
        if (sensitive) part.fill(0);
      }
      if (p + limit < bytes.length && pause)
        await new Promise((r) => setTimeout(r, pause));
    }
  }
  async function exchange(command, body = new Uint8Array(0), block = 0, deadline = timeout) {
    check();
    if (request) throw new ViatomError17("busy");
    const seq = o.family === "oxy" ? viatomBound(block, 0, 65535) : sequence++ & 255;
    return bounded2(async () => {
      let wire = body;
      const sessionCipher = cipherOwner.provider;
      if (sessionCipher && body.length && command !== 255) {
        wire = viatomBytes(
          await track(Promise.resolve(cipherOwner.encrypt(body.slice()))),
          16,
          o.maxPayloadBytes ?? 8192
        );
        if (wire.length !== Math.ceil((body.length + 1) / 16) * 16)
          throw new ViatomError17("format");
      }
      check();
      const bytes = encodeViatomRequest(o.family, command, seq, wire);
      let resolve, reject;
      const reply = new Promise((a, b) => {
        resolve = a;
        reject = b;
      });
      void reply.catch(() => {
      });
      request = { command, sequence: seq, resolve, reject };
      try {
        await writeFrame(bytes, command === 255);
        const frame = await reply;
        if (sessionCipher && encryptedReplies.has(command) && frame.payload.length) {
          if (frame.payload.length % 16) throw new ViatomError17("format");
          const decoded = viatomBytes(
            await track(
              Promise.resolve(cipherOwner.decrypt(frame.payload.slice()))
            ),
            Math.max(0, frame.payload.length - 16),
            frame.payload.length - 1
          );
          check();
          return {
            ...frame,
            decodedPayload: decoded,
            cipher: "aes-128-ecb-pkcs7"
          };
        }
        return frame;
      } finally {
        request = void 0;
        if (command === 255) bytes.fill(0);
      }
    }, deadline);
  }
  async function prepareNativeFiles() {
    const a = o.fileAccess;
    if (!a || a.mode === "host-prepared-plaintext" || isViatomKeyAccess(a))
      return;
    if (info?.family !== "oxy2" || new TextDecoder().decode(info.branchBytes) !== a.expectedBranch)
      throw new ViatomError17("ownership");
    if (a.mode === "o2rings-hid-no-reply" && info.firmware.some((v, i) => v !== [1, 0, 5, 0][i]))
      throw new ViatomError17("ownership");
    let transport;
    if (a.mode === "t8520-no-reply") {
      const observe = a.transport;
      transport = validateViatomTransport(
        typeof observe === "function" ? await bounded2(
          async () => observe({ deviceId: o.expectedDeviceId, signal: life.signal })
        ) : observe,
        o.expectedDeviceId
      );
    } else if (!hidLink) throw new ViatomError17("input");
    const quiet = a.quietMs ?? 1e3;
    authGuard = true;
    authAttempted = true;
    try {
      await bounded2(async () => {
        const token = encodeViatomOxy2Auth(
          a.unixSeconds ?? Math.floor(Date.now() / 1e3),
          a.serialPrefix,
          a.mode === "o2rings-hid-no-reply" ? "desktop-u32le" : "sdk-bit-shifts"
        );
        const frame = encodeViatomRequest("oxy2", 255, 0, token);
        try {
          await writeFrame(frame, true);
        } finally {
          token.fill(0);
          frame.fill(0);
        }
        await new Promise((resolve, reject) => {
          const done = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", cancel);
            resolve();
          };
          const cancel = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", cancel);
            reject(failure ?? new ViatomError17("closed"));
          };
          const timer = setTimeout(done, quiet);
          life.signal.addEventListener("abort", cancel, { once: true });
          if (life.signal.aborted) cancel();
        });
        if (decoder.bufferedBytes) throw new ViatomError17("format");
      }, timeout + quiet);
    } finally {
      authGuard = false;
    }
    check();
    sequence = 0;
    autoRtSwitch = "possibly-zero";
    const auto = await exchange(16, Uint8Array.of(0));
    if (auto.payload.length) throw new ViatomError17("format");
    autoRtSwitch = "zero-acknowledged";
    const configurationRaw = await exchange(0), configuration2 = decodeViatomConfig(configurationRaw.payload);
    let fileReadReset;
    if (a.clearFileReadState) {
      fileState = "possibly-open";
      fileReadReset = await exchange(244);
      if (fileReadReset.payload.length) throw new ViatomError17("format");
      fileState = "closed";
    }
    const receipt = {
      auth: "no-reply-observed",
      quietMs: quiet,
      autoRtSwitch: "zero-acknowledged",
      configuration: configuration2,
      configurationRaw,
      fileReadReset,
      completedTimeMs: Date.now()
    };
    preparation = a.mode === "t8520-no-reply" ? {
      ...receipt,
      profile: a.mode,
      branch: a.expectedBranch,
      transport: { ...transport, kind: "ble" }
    } : {
      ...receipt,
      profile: a.mode,
      branch: a.expectedBranch,
      transport: hidLink.identity()
    };
  }
  const stopCipher = () => cipherOwner.close();
  async function prepareKeyFiles() {
    const a = o.fileAccess;
    if (!isViatomKeyAccess(a)) return;
    const pinned = () => {
      if (info?.family !== "oxy2" || new TextDecoder().decode(info.branchBytes) !== a.expectedBranch || info.firmware.some((v, i) => v !== a.expectedFirmware[i]))
        throw new ViatomError17("ownership");
    };
    pinned();
    const observe = a.mode === "oxy2-ble-key-reply" ? a.transport : void 0;
    const transport = a.mode === "oxy2-ble-key-reply" ? validateViatomTransport(
      typeof observe === "function" ? await bounded2(
        async () => observe({
          deviceId: o.expectedDeviceId,
          signal: life.signal
        })
      ) : observe,
      o.expectedDeviceId
    ) : hidLink.identity();
    authAttempted = true;
    const token = encodeViatomOxy2Auth(
      a.unixSeconds ?? Math.floor(Date.now() / 1e3),
      a.serialPrefix,
      a.authEncoding
    );
    let auth, key;
    try {
      auth = await exchange(255, token, 0, a.authTimeoutMs ?? 1e3);
      key = decodeViatomOxy2KeyReply(auth.payload);
      await bounded2(async () => {
        const material = key;
        key = void 0;
        await cipherOwner.open(material, a.createCipher);
        if (closed) throw new ViatomError17("closed");
      });
    } finally {
      token.fill(0);
      auth?.payload.fill(0);
      auth?.raw.fill(0);
      key?.fill(0);
    }
    check();
    autoRtSwitch = "possibly-zero";
    const auto = await exchange(16, Uint8Array.of(0));
    if (bodyOf(auto).length) throw new ViatomError17("format");
    autoRtSwitch = "zero-acknowledged";
    const configurationRaw = await exchange(0), configuration2 = decodeViatomConfig(bodyOf(configurationRaw));
    infoResponse = await exchange(225);
    info = decodeViatomInfo("oxy2", bodyOf(infoResponse));
    pinned();
    pinViatomInfo(info, o.expectedSerial, o.expectedInfo);
    pinViatomBinaryInfo(info, o.expectedInfoPayload);
    let fileReadReset;
    if (a.clearFileReadState) {
      fileState = "possibly-open";
      fileReadReset = await exchange(244);
      if (bodyOf(fileReadReset).length) throw new ViatomError17("format");
      fileState = "closed";
    }
    const receipt = {
      branch: a.expectedBranch,
      firmware: [...a.expectedFirmware],
      auth: "key-reply-observed",
      cipher: "aes-128-ecb-pkcs7",
      authEncoding: a.authEncoding,
      encryptedReplyCommands: [
        ...encryptedReplies
      ],
      autoRtSwitch: "zero-acknowledged",
      configuration: configuration2,
      configurationRaw,
      fileReadReset,
      completedTimeMs: Date.now()
    };
    preparation = a.mode === "oxy2-ble-key-reply" ? {
      ...receipt,
      profile: a.mode,
      transport: {
        ...transport,
        kind: "ble"
      }
    } : { ...receipt, profile: a.mode, transport: hidLink.identity() };
  }
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : o.hid ? hidLink = openViatomHidLink(o.hid, o.expectedDeviceId, {
        signal: life.signal,
        timeoutMs: timeout,
        closeTimeoutMs: closeTimeout,
        onError: fail
      }) : openCommandGatt2(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: viatomGatt3[o.family],
          Error: ViatomError17
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (!owners3.has(candidate)) await candidate.close();
        throw new ViatomError17("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners3.has(link))
      throw new ViatomError17("ownership");
    owners3.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError17("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    const frame = await exchange(o.family === "oxy" ? 20 : 225);
    infoResponse = frame;
    info = decodeViatomInfo(o.family, frame.payload);
    pinViatomInfo(info, o.expectedSerial, o.expectedInfo);
    pinViatomBinaryInfo(info, o.expectedInfoPayload);
    check();
    await prepareNativeFiles();
    await prepareKeyFiles();
    check();
    readyDone = true;
  })().catch((error) => {
    throw normalize(error);
  });
  void ready.catch((e) => fail(e));
  function close() {
    if (closing) return closing;
    closed = true;
    decoder.reset();
    o.signal?.removeEventListener("abort", abort);
    request?.reject(new ViatomError17(o.signal?.aborted ? "aborted" : "closed"));
    request = void 0;
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (r) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(r);
      };
      const timer = setTimeout(() => {
        live = false;
        if (owned || !link) life.abort();
        void (owned ? link?.close() : void 0);
        finish({
          forced: true,
          linkClosed: false,
          nativeAcquisitionStopped: false,
          fileReadClosed: fileState === "none" ? null : fileState === "closed",
          autoRtSwitch,
          cipherClosed: cipherOwner.closedReceipt
        });
      }, closeTimeout);
      void Promise.resolve().then(async () => {
        if (owned || !link) life.abort();
        const cipherStop = stopCipher();
        let forced = false, linkClosed = false;
        if (owned && link) {
          try {
            const r = await link.close();
            forced = r.forced;
            linkClosed = !r.forced && link.closed;
          } catch {
            forced = true;
          }
        }
        live = false;
        if (owned && link && linkClosed) {
          await Promise.allSettled([...pending]);
          owners3.delete(link);
        } else if (!link && pending.size) forced = true;
        await cipherStop;
        finish({
          forced: forced || cipherOwner.closedReceipt === false,
          linkClosed,
          nativeAcquisitionStopped: false,
          fileReadClosed: fileState === "none" ? null : fileState === "closed",
          autoRtSwitch,
          cipherClosed: cipherOwner.closedReceipt
        });
      }).catch(
        () => finish({
          forced: true,
          linkClosed: false,
          nativeAcquisitionStopped: false,
          fileReadClosed: fileState === "none" ? null : fileState === "closed",
          autoRtSwitch,
          cipherClosed: cipherOwner.closedReceipt
        })
      );
    });
    return closing;
  }
  async function operation(fn, signal) {
    check();
    if (busy) throw new ViatomError17("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError17("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      return await fn();
    } catch (e) {
      void close();
      throw normalize(e);
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  const checkFileAccess = () => {
    check();
    if (o.family === "oxy2" && !o.fileAccess)
      throw new ViatomError17("access-required");
  };
  async function readFile(name, options = {}) {
    const body = encodeViatomFileName(o.family, name), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
    if (onChunk !== void 0 && typeof onChunk !== "function")
      throw new ViatomError17("input");
    if (signal?.aborted) throw new ViatomError17("aborted");
    checkFileAccess();
    return operation(async () => {
      const timer = setTimeout(
        () => fail(new ViatomError17("deadline")),
        duration
      );
      let start, end, attempted = false;
      try {
        if (signal?.aborted) {
          fail(new ViatomError17("aborted"));
          check();
        }
        attempted = true;
        fileState = "possibly-open";
        start = await exchange(o.family === "oxy" ? 3 : 242, body);
        const startBody = bodyOf(start);
        if (startBody.length < 4) throw new ViatomError17("format");
        const size = new DataView(
          startBody.buffer,
          startBody.byteOffset,
          startBody.byteLength
        ).getUint32(0, true);
        if (size === 0) throw new ViatomError17("format");
        if (size > max) throw new ViatomError17("capacity");
        const bytes = new Uint8Array(size);
        let offset = 0, chunks = 0;
        while (offset < size) {
          if (chunks >= maxChunks) throw new ViatomError17("capacity");
          const position = new Uint8Array(4);
          new DataView(position.buffer).setUint32(0, offset, true);
          const frame = await exchange(
            o.family === "oxy" ? 4 : 243,
            o.family === "oxy" ? void 0 : position,
            chunks
          ), n = bodyOf(frame).length;
          if (!n || n > size - offset) throw new ViatomError17("format");
          if (o.fileAccess && n > (o.fileAccess.mode === "host-prepared-plaintext" ? o.fileAccess.maxChunkBytes : 512))
            throw new ViatomError17("capacity");
          bytes.set(bodyOf(frame), offset);
          if (onChunk)
            await bounded2(async () => {
              await onChunk({
                source: o.source,
                family: o.family,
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
        end = await exchange(o.family === "oxy" ? 5 : 244);
        fileState = "closed";
        return {
          source: o.source,
          family: o.family,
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
          if (attempted && !end && !closed) {
            await exchange(o.family === "oxy" ? 5 : 244);
            fileState = "closed";
          }
        } finally {
          clearTimeout(timer);
        }
      }
    }, signal);
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    metadata() {
      if (!info || !readyDone) throw new ViatomError17("closed");
      return {
        family: o.family,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        mode: isViatomKeyAccess(o.fileAccess) ? "file-sync-encrypted" : o.fileAccess ? "file-sync-plaintext" : "read-only-plaintext",
        preparation: preparation ? structuredClone(preparation) : void 0,
        hid: hidLink?.identity(),
        expectedSerial: o.expectedSerial === void 0 ? void 0 : String(o.expectedSerial)
      };
    },
    close,
    stats: () => ({ frames, polls, ignored, hid: hidLink?.stats() }),
    listFiles: async () => {
      checkFileAccess();
      return operation(async () => {
        if (o.family === "oxy2" && o.expectedInfoPayload) {
          const refreshed = await exchange(225), next = decodeViatomInfo("oxy2", bodyOf(refreshed));
          pinViatomInfo(next, o.expectedSerial, o.expectedInfo);
          pinViatomBinaryInfo(next, o.expectedInfoPayload);
          info = next;
          infoResponse = refreshed;
        }
        const raw = await exchange(o.family === "oxy" ? 20 : 241);
        if (o.family === "oxy") {
          const next = decodeViatomInfo("oxy", bodyOf(raw));
          if (next.family !== "oxy") throw new ViatomError17("format");
          pinViatomInfo(next, o.expectedSerial, o.expectedInfo);
          info = next;
          infoResponse = raw;
          if (typeof next.FileList !== "string")
            throw new ViatomError17("unsupported");
          return {
            source: o.source,
            family: o.family,
            files: decodeViatomFileList("oxy", next.FileList),
            raw
          };
        }
        return {
          source: o.source,
          family: o.family,
          files: decodeViatomFileList("oxy2", bodyOf(raw)),
          raw
        };
      });
    },
    readFile,
    getInfo: () => operation(async () => {
      const raw = await exchange(o.family === "oxy" ? 20 : 225), r = decodeViatomInfo(o.family, bodyOf(raw));
      pinViatomInfo(r, o.expectedSerial, o.expectedInfo);
      pinViatomBinaryInfo(r, o.expectedInfoPayload);
      info = r;
      infoResponse = raw;
      return structuredClone(r);
    }),
    ...o.family === "oxy2" ? {
      getConfig: () => operation(async () => configuration(bodyOf(await exchange(0))))
    } : {},
    ...o.family === "oxy2" && parameters ? {
      getParameters: () => operation(async () => {
        const frame = await exchange(2);
        return {
          data: parameters(bodyOf(frame)),
          frame,
          source: o.source
        };
      })
    } : {},
    getRawPpg: () => operation(async () => {
      const frame = await exchange(
        o.family === "oxy" ? 28 : 5,
        o.family === "oxy" ? Uint8Array.of(0) : Uint8Array.of(7, 1)
      ), data = o.family === "oxy" ? decodeViatomRawPpg(bodyOf(frame)) : decodeViatomOxy2Ppg(bodyOf(frame)), receivedTimeMs = frame.receivedTimeMs, startIndex = rawPpgSamples;
      if (data.kind === "samples") rawPpgSamples += data.count;
      return {
        kind: "raw-ppg",
        source: o.source,
        data,
        frame,
        receivedTimeMs,
        index: polls++,
        startIndex,
        clock: { kind: "utc-ms", timeMs: receivedTimeMs },
        clockBasis: "host-receipt"
      };
    }),
    getBattery: () => operation(
      async () => o.family === "oxy2" ? decodeViatomBattery(bodyOf(await exchange(228))) : decodeViatomLive("oxy", 23, (await exchange(23)).payload)
    ),
    read: () => operation(async () => {
      const frames2 = [], readings = [];
      for (const command of o.family === "oxy" ? [23, ...o.waveform ? [27] : []] : [4]) {
        const f = await exchange(
          command,
          command === 27 ? Uint8Array.of(0) : void 0
        );
        frames2.push(f);
        readings.push(decodeLiveBinding(o.family, command, bodyOf(f)));
      }
      const receivedTimeMs = frames2[frames2.length - 1].receivedTimeMs;
      return {
        kind: "live",
        source: o.source,
        receivedTimeMs,
        index: polls++,
        readings,
        frames: frames2,
        clock: { kind: "utc-ms", timeMs: receivedTimeMs },
        clockBasis: "host-receipt"
      };
    })
  });
}

// src/integrations/viatom/oxy-file.ts
function snapshotOxyFile(input, policy2) {
  if (!input || input.profile !== policy2.profile || input.model !== policy2.model || !policy2.wires.includes(input.wireFamily) || ["streams", "responseCounter", "authentication", "waveform"].some(
    (k) => Object.hasOwn(input, k)
  ))
    throw new ViatomError18("input");
  const selected = input;
  if (selected.wireFamily === "oxy")
    return {
      ...input,
      ...snapshotViatomClassicBinding(selected)
    };
  if (!input.fileAccess || input.fileAccess.mode !== "host-prepared-plaintext" || Object.hasOwn(input, "expectedInfo"))
    throw new ViatomError18("input");
  viatomBound(input.fileAccess.maxChunkBytes, 1, 512);
  return {
    ...input,
    ...snapshotViatomA5Binding(input)
  };
}
function createOxyFile(input, policy2) {
  const o = snapshotOxyFile(input, policy2), c = o.wireFamily === "oxy" ? createViatom({
    ...o,
    family: "oxy",
    expectedSerial: o.expectedInfo.SN
  }) : createViatom({ ...o, family: "oxy2" });
  return Object.freeze({
    ready: c.ready,
    get closed() {
      return c.closed;
    },
    getInfo: c.getInfo,
    getBattery: c.getBattery,
    listFiles: c.listFiles,
    readFile: c.readFile,
    stats: c.stats,
    close: c.close,
    metadata() {
      return {
        ...c.metadata(),
        family: o.wireFamily,
        profile: o.profile,
        model: o.model,
        sdkModelId: policy2.sdkModelId,
        productFamily: policy2.productFamily,
        radio: o.wireFamily === "oxy" ? "classic14839" : "e8fb",
        recordingProfile: policy2.recordingProfile(o.wireFamily)
      };
    }
  });
}

// src/integrations/viatom/oxy-s2/file-client.ts
var policy = {
  profile: "oxy-s2-files-sdk139-plaintext",
  model: "BBSM S2",
  sdkModelId: 65,
  productFamily: "oxy-s2",
  wires: ["oxy", "oxy2"],
  recordingProfile: (wire) => wire === "oxy" ? "oxy-s2-classic40-stored-sdk139" : "oxy-s2-sleep-stored-sdk139"
};
function snapshotS2File(input) {
  return snapshotOxyFile(input, policy);
}
function createViatomS2File(input) {
  return createOxyFile(input, policy);
}

// src/integrations/viatom/oxy-s2/recordings.ts
import { ViatomError as ViatomError24 } from "../viatom-types.js";

// src/integrations/viatom/file-acquisition.ts
import { ViatomError as ViatomError19 } from "../viatom-types.js";
function prepareViatomFileAcquisition(input, maxBytes, snapshot, open) {
  if (!input || (input.native !== void 0 ? !input.native || input.bytes !== void 0 : !(input.bytes instanceof Uint8Array)))
    throw new ViatomError19("input");
  const source = createSource({
    ...input.source,
    ...input.native ? { deviceId: input.native.expectedDeviceId } : {}
  }), native = input.native ? snapshot(input.native, source) : null, name = input.native?.fileName, download = { ...input.native?.download };
  const body = input.bytes === void 0 ? void 0 : (() => {
    if (typeof SharedArrayBuffer !== "undefined" && input.bytes.buffer instanceof SharedArrayBuffer)
      throw new ViatomError19("input");
    if (input.bytes.length > maxBytes) throw new ViatomError19("capacity");
    return new Uint8Array(input.bytes);
  })();
  if (native) {
    encodeViatomFileName("oxy2", name);
    viatomBound(download.maxBytes ?? maxBytes, 1, 67108864);
    viatomBound(download.maxChunks ?? 8192, 1, 65536);
    viatomBound(download.timeoutMs ?? 12e4, 1, 36e5);
    if (download.onChunk !== void 0 && typeof download.onChunk !== "function")
      throw new ViatomError19("input");
  }
  return {
    source,
    async acquire(signal) {
      if (signal.aborted) throw new ViatomError19("aborted");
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
      if (signal.aborted) throw new ViatomError19("aborted");
      if (close.forced || !close.linkClosed || close.fileReadClosed !== true)
        throw new ViatomError19("transport");
      const { bytes, ...rest } = file;
      return { bytes, receipt: { metadata, download: rest, close } };
    }
  };
}

// src/integrations/viatom/oxy-classic-device.ts
import {
  ViatomError as ViatomError21
} from "../viatom-types.js";

// src/integrations/viatom/recording.ts
import {
  ViatomError as ViatomError20
} from "../viatom-types.js";
function openViatomRecording(input, options) {
  const o = { ...options }, max = viatomBound(o.maxBytes ?? 4194304, 40, 67108864), maxSamples = viatomBound(o.maxSamples ?? 1e6, 1, 8e6);
  if (!["oxy", "oxy2"].includes(o.family) || o.checksum !== void 0 && !["require", "preserve"].includes(o.checksum))
    throw new ViatomError20("input");
  const bytes = viatomBytes(input, 40, max), d = new DataView(bytes.buffer), u16 = (p) => d.getUint16(p, true), u32 = (p) => d.getUint32(p, true);
  let header, start, stride, count;
  if (o.family === "oxy") {
    if (![3, 5].includes(bytes[0]) || bytes[1] !== 0)
      throw new ViatomError20("unsupported");
    if ((bytes.length - 40) % 5 !== 0) throw new ViatomError20("format");
    start = 40;
    stride = 5;
    count = (bytes.length - 40) / 5;
    const year = u16(2), month = bytes[4], day = bytes[5], hour = bytes[6], minute = bytes[7], second = bytes[8], duration = u16(13), date = /* @__PURE__ */ new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(hour, minute, second, 0);
    if (year < 1970 || year > 9999 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || hour > 23 || minute > 59 || second > 59)
      throw new ViatomError20("format");
    const summary = {
      asleepSeconds: u16(15),
      averageSpo2: bytes[17],
      minimumSpo2: bytes[18],
      drops3: bytes[19],
      drops4: bytes[20],
      percentBelow90: bytes[21],
      secondsBelow90: u16(22),
      dipsBelow90: bytes[24],
      oxygenScoreRaw: bytes[25],
      steps: u32(26)
    };
    header = {
      family: "oxy",
      version: bytes[0],
      mode: bytes[1],
      samples: count,
      stride,
      header: bytes.slice(0, 40),
      summary,
      declaredBytes: u32(9),
      integrity: "not-provided",
      timing: {
        kind: "device-calendar",
        year,
        month,
        day,
        hour,
        minute,
        second,
        durationSeconds: duration,
        nominalInterval: count ? {
          numerator: duration,
          denominator: count,
          source: "duration/count"
        } : null
      }
    };
  } else {
    if (bytes.length < 58 || bytes[0] !== 1 || bytes[1] !== 3 || bytes.subarray(2, 8).some((b) => b !== 0))
      throw new ViatomError20("unsupported");
    const t = bytes.length - 48;
    if (u32(t + 4) !== 3663336008) throw new ViatomError20("format");
    const channel = bytes[t + 17], width = bytes[t + 18];
    if (channel > 1 || width !== (channel === 0 ? 2 : 3))
      throw new ViatomError20("unsupported");
    start = 10;
    stride = width;
    if ((t - start) % stride !== 0) throw new ViatomError20("format");
    count = (t - start) / stride;
    if (u32(t + 12) !== count || bytes[t + 16] === 0)
      throw new ViatomError20("format");
    let sum = 0;
    for (let i = 0; i < t; i++) sum = sum + bytes[i] >>> 0;
    const verified = sum === u32(t);
    if (!verified && o.checksum !== "preserve") throw new ViatomError20("format");
    header = {
      family: "oxy2",
      version: bytes[0],
      samples: count,
      stride,
      header: bytes.slice(0, 10),
      trailer: bytes.slice(t),
      headerTag: u16(8),
      declaredCount: u32(t + 12),
      integrity: verified ? "sum32-verified" : "sum32-mismatch",
      timing: {
        kind: "device-wall-word",
        word8: u32(t + 8),
        intervalSeconds: bytes[t + 16],
        interpretation: "source-profile-not-utc"
      },
      summary: {
        asleepSeconds: u16(t + 32),
        averageSpo2: bytes[t + 34],
        minimumSpo2: bytes[t + 35],
        drops3: bytes[t + 36],
        drops4: bytes[t + 37],
        percentBelow90: bytes[t + 38],
        secondsBelow90: u16(t + 39),
        dipsBelow90: bytes[t + 41],
        oxygenScoreRaw: bytes[t + 42],
        steps: u32(t + 43),
        averagePulse: bytes[t + 47]
      }
    };
  }
  if (count > maxSamples) throw new ViatomError20("capacity");
  return Object.freeze({
    metadata: () => structuredClone(header),
    bytes: () => new Uint8Array(bytes),
    readBlock(from, n) {
      viatomBound(from, 0, count);
      viatomBound(n, 0, Math.min(count - from, 4096));
      const spo2 = new Uint8Array(n), pulseRate = new Uint16Array(n), flags = new Uint8Array(n), motion = o.family === "oxy2" && stride === 2 ? null : new Uint8Array(n), spo2Invalid = new Uint8Array(n), pulseInvalid = new Uint8Array(n), sampleIndices = new Uint32Array(n);
      for (let i = 0; i < n; i++) {
        const p = start + (from + i) * stride, s = bytes[p], r = stride === 5 ? u16(p + 1) : bytes[p + 1];
        spo2[i] = s;
        pulseRate[i] = r;
        sampleIndices[i] = from + i;
        spo2Invalid[i] = s === 0 || s === 127 || s === 255 ? 1 : 0;
        pulseInvalid[i] = r === 0 || r === 255 || r === 511 || r === 65535 ? 1 : 0;
        flags[i] = stride === 5 ? bytes[p + 4] : stride === 3 ? bytes[p + 2] : 0;
        if (motion) motion[i] = stride === 5 ? bytes[p + 3] : flags[i] & 63;
      }
      return {
        start: from,
        count: n,
        sampleIndices,
        spo2,
        pulseRate,
        flags,
        motion,
        spo2Invalid,
        pulseInvalid,
        raw: bytes.slice(start + from * stride, start + (from + n) * stride),
        done: from + n === count
      };
    }
  });
}

// src/integrations/viatom/oxy-classic-device.ts
function oxyClassicRecordingPolicy(input, profile) {
  if (!input || input.profile !== profile || ![3, 5].includes(input.expectedVersion))
    throw new ViatomError21("input");
  return {
    ...input,
    maxBytes: viatomBound(input.maxBytes ?? 4194304, 40, 67108864),
    maxSamples: viatomBound(input.maxSamples ?? 1e6, 1, 8e6),
    batchSamples: viatomBound(input.batchSamples ?? 256, 1, 4096)
  };
}
function oxyClassicRecordingDevice(mapping, input, policy2, a) {
  const p = oxyClassicRecordingPolicy(input, policy2.profile);
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["oxygenSaturation", "heartRate", "activity", "profile"].includes(k) || v !== true
  ))
    throw new ViatomError21("input");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => {
          const metadata = c.metadata();
          if (key === "profile")
            return { source: a.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(p.batchSamples);
          return {
            source: a.source,
            metadata,
            kind: "data",
            block,
            done: block.done
          };
        },
        select: (r) => {
          if (key === "profile") return r.metadata;
          if (r.kind !== "data" || !r.block.count) return;
          if (key === "activity") return r.block;
          return {
            values: key === "heartRate" ? r.block.pulseRate : r.block.spo2,
            invalid: key === "heartRate" ? r.block.pulseInvalid : r.block.spo2Invalid,
            unit: key === "heartRate" ? "bpm" : "%",
            sampleIndices: r.block.sampleIndices,
            clockBasis: "sample-index"
          };
        }
      }
    ])
  );
  return pullDevice({
    id: `viatom:${policy2.profile}`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await a.acquire(signal);
      if (bytes[0] !== p.expectedVersion) throw new ViatomError21("format");
      let reader = openViatomRecording(bytes, {
        family: "oxy",
        maxBytes: p.maxBytes,
        maxSamples: p.maxSamples
      }), position = 0;
      const header = reader.metadata(), metadata = { ...policy2, recording: header };
      const check = () => {
        if (!reader) throw new ViatomError21("closed");
        return reader;
      };
      return {
        get closed() {
          return !reader;
        },
        metadata: () => {
          check();
          return structuredClone(metadata);
        },
        bytes: () => check().bytes(),
        readBlock: (samples = 256) => {
          viatomBound(samples, 1, 4096);
          const block = check().readBlock(
            position,
            Math.min(samples, header.samples - position)
          );
          position += block.count;
          return block;
        },
        acquisition: () => receipt ? structuredClone(receipt) : null,
        close: () => {
          reader = void 0;
        }
      };
    }
  });
}

// src/integrations/viatom/oxy-sleep-device.ts
import { ViatomError as ViatomError23 } from "../viatom-types.js";

// src/integrations/viatom/oxy-s3/recording.ts
import { ViatomError as ViatomError22 } from "../viatom-types.js";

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

// src/integrations/viatom/oxy-s3/recording.ts
function sleepRecordingPolicy(o, profile) {
  if (!o || o.profile !== profile || !["header80", "trailer88"].includes(o.layout))
    throw new ViatomError22("input");
  viatomBound(o.expectedVersion, 0, 255);
  viatomBound(o.expectedType, 0, 255);
  if (o.layout === "trailer88") {
    if (o.checksum !== "preserve") throw new ViatomError22("input");
    viatomBound(o.expectedDeviceModel, 0, 65535);
    viatomBound(o.expectedChannelType, 0, 255);
    viatomBound(o.expectedChannelBytes, 0, 255);
  } else if ([
    "checksum",
    "expectedDeviceModel",
    "expectedChannelType",
    "expectedChannelBytes"
  ].some((k) => Object.hasOwn(o, k)))
    throw new ViatomError22("input");
  return {
    ...o,
    maxBytes: viatomBound(
      o.maxBytes ?? 4194304,
      o.layout === "header80" ? 80 : 98,
      67108864
    ),
    maxSamples: viatomBound(o.maxSamples ?? 1e6, 0, 8e6)
  };
}
function openOxySleepRecording(input, options, policy2) {
  const p = sleepRecordingPolicy(options, policy2.profile), modern = p.layout === "trailer88", start = modern ? 10 : 80, overhead = modern ? 98 : 80;
  if (!(input instanceof Uint8Array)) throw new ViatomError22("input");
  if (input.length < overhead || (input.length - overhead) % 4)
    throw new ViatomError22("format");
  if (input.length > p.maxBytes) throw new ViatomError22("capacity");
  const samples = (input.length - overhead) / 4;
  if (samples > p.maxSamples) throw new ViatomError22("capacity");
  let raw = viatomBytes(input, overhead, p.maxBytes), d = new DataView(raw.buffer);
  const u16 = (i) => d.getUint16(i, true), u32 = (i) => d.getUint32(i, true), tail = start + samples * 4;
  if (raw[0] !== p.expectedVersion || raw[1] !== p.expectedType)
    throw new ViatomError22("format");
  const hasTrailerMagic = raw.length > 84 && u32(raw.length - 84) === 3663336008;
  if (modern !== hasTrailerMagic) throw new ViatomError22("format");
  if (p.layout === "trailer88" && (u16(8) !== p.expectedDeviceModel || raw[tail + 17] !== p.expectedChannelType || raw[tail + 18] !== p.expectedChannelBytes || u32(tail + 12) !== samples))
    throw new ViatomError22("format");
  if (!modern && u32(9) !== raw.length) throw new ViatomError22("format");
  const summary = {
    asleepTimeRaw: u16(modern ? tail + 32 : 15),
    averageSpo2Raw: raw[modern ? tail + 34 : 17],
    minimumSpo2Raw: raw[modern ? tail + 35 : 18],
    drops3Raw: raw[modern ? tail + 36 : 19],
    drops4Raw: raw[modern ? tail + 37 : 20],
    asleepPercentRaw: raw[modern ? tail + 38 : 24],
    durationBelow90Raw: u16(modern ? tail + 39 : 21),
    dropsBelow90Raw: raw[modern ? tail + 41 : 23],
    oxygenScoreRaw: raw[modern ? tail + 42 : 25],
    stepsRaw: u32(modern ? tail + 43 : 26),
    averageHeartRateRaw: modern ? raw[tail + 47] : u16(30),
    startTimestampRaw: u32(modern ? tail + 48 : 40),
    endTimestampRaw: u32(modern ? tail + 52 : 44),
    awakeDurationRaw: u32(modern ? tail + 56 : 48),
    deepDurationRaw: u32(modern ? tail + 60 : 52),
    lightDurationRaw: u32(modern ? tail + 64 : 56),
    totalDurationRaw: u32(modern ? tail + 68 : 60),
    wakeCountRaw: raw[modern ? tail + 72 : 64],
    interpretation: "vendor-summary"
  }, interval = modern ? raw[tail + 16] : null, metadata = {
    profile: p.profile,
    model: policy2.model,
    sdkModelId: policy2.sdkModelId,
    layout: p.layout,
    version: raw[0],
    type: raw[1],
    bytes: raw.length,
    samples,
    rowBytes: 4,
    header: raw.slice(0, start),
    trailer: modern ? raw.slice(tail) : null,
    summary,
    calendar: modern ? null : checkmeCalendar(raw.subarray(2, 9)),
    sourceTimeRaw: modern ? u32(tail + 8) : null,
    clockBasis: "native-calendar-or-word-unresolved",
    sampleRateHz: null,
    durationRaw: modern ? samples * interval : u16(13),
    declaredSizeRaw: modern ? u32(tail + 12) : u32(9),
    intervalRaw: interval,
    deviceModelRaw: modern ? u16(8) : null,
    channelTypeRaw: modern ? raw[tail + 17] : null,
    channelBytesRaw: modern ? raw[tail + 18] : null,
    checksumRaw: modern ? u32(tail) : null,
    magicRaw: modern ? u32(tail + 4) : null,
    integrity: "unverified"
  };
  let closed = false, position = 0;
  const check = () => {
    if (closed) throw new ViatomError22("closed");
  };
  return {
    get closed() {
      return closed;
    },
    metadata() {
      check();
      return structuredClone(metadata);
    },
    bytes() {
      check();
      return raw.slice();
    },
    close() {
      if (closed) return;
      closed = true;
      raw = new Uint8Array();
      d = new DataView(raw.buffer);
    },
    readBlock(requested = 256) {
      check();
      const n = viatomBound(requested, 1, 4096), at = position, count = Math.min(n, samples - position);
      position += count;
      const bytes = raw.slice(start + at * 4, start + position * 4), spo2 = new Uint8Array(count), pulseRate = new Uint8Array(count), motionFlagsRaw = new Uint8Array(count), motionSdk = new Uint8Array(count), remindHeartRate = new Uint8Array(count), remindSpo2 = new Uint8Array(count), sleepFlagsRaw = new Uint8Array(count), quietRaw = new Uint8Array(count), sleepStatusRaw = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        spo2[i] = bytes[i * 4];
        pulseRate[i] = bytes[i * 4 + 1];
        const motion = bytes[i * 4 + 2], sleep2 = bytes[i * 4 + 3];
        motionFlagsRaw[i] = motion;
        motionSdk[i] = (motion & 63) * 2;
        remindHeartRate[i] = motion >> 6 & 1;
        remindSpo2[i] = motion >> 7;
        sleepFlagsRaw[i] = sleep2;
        quietRaw[i] = sleep2 & 15;
        sleepStatusRaw[i] = sleep2 >> 4;
      }
      const data = {
        raw: bytes,
        startSample: at,
        spo2,
        pulseRate,
        motionFlagsRaw,
        motionSdk,
        remindHeartRate,
        remindSpo2,
        sleepFlagsRaw,
        quietRaw,
        sleepStatusRaw,
        clockBasis: "sample-index",
        validity: "not-specified"
      };
      return { start: at, count, done: position === samples, data };
    }
  };
}

// src/integrations/viatom/oxy-sleep-device.ts
function oxySleepRecordingDevice(mapping, input, policy2, a) {
  const p = sleepRecordingPolicy(input, policy2.profile), batch = viatomBound(input.batchSamples ?? 256, 1, 4096);
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "sleep",
      "oxygenSaturation",
      "heartRate",
      "activity",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError23("input");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => {
          const metadata = c.metadata();
          if (key === "profile")
            return {
              source: a.source,
              metadata,
              kind: "oxy-sleep-profile",
              done: true
            };
          const block = c.readBlock(batch);
          return {
            source: a.source,
            metadata,
            kind: "oxy-sleep-data",
            block,
            done: block.done
          };
        },
        select: (r) => {
          if (key === "profile") return r.metadata;
          if (r.kind !== "oxy-sleep-data" || !r.block.count) return;
          const data = r.block.data;
          if (key === "sleep")
            return {
              summary: r.metadata.summary,
              samples: data,
              interpretation: "vendor-summary-and-codes"
            };
          if (key === "activity") return data;
          return {
            values: key === "heartRate" ? data.pulseRate : data.spo2,
            unit: key === "heartRate" ? "bpm" : "%",
            startSample: data.startSample,
            clockBasis: "sample-index",
            sampleRateHz: null,
            validity: "not-specified"
          };
        }
      }
    ])
  );
  return pullDevice({
    id: `viatom:${policy2.profile}`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await a.acquire(signal), r = openOxySleepRecording(bytes, p, policy2);
      return {
        get closed() {
          return r.closed;
        },
        metadata: r.metadata,
        bytes: r.bytes,
        readBlock: r.readBlock,
        close: r.close,
        acquisition: () => receipt ? structuredClone(receipt) : null
      };
    }
  });
}

// src/integrations/viatom/oxy-s2/recordings.ts
var classic = {
  profile: "oxy-s2-classic40-stored-sdk139",
  model: "BBSM S2",
  sdkModelId: 65
};
var sleep = {
  profile: "oxy-s2-sleep-stored-sdk139",
  model: "BBSM S2",
  sdkModelId: 65
};
function openViatomS2SleepRecording(bytes, options) {
  return openOxySleepRecording(bytes, options, sleep);
}
function viatomS2RecordingDevice(mapping, input) {
  const p = oxyClassicRecordingPolicy(input, classic.profile);
  if (input.native && input.native.wireFamily !== "oxy")
    throw new ViatomError24("input");
  const a = prepareViatomFileAcquisition(
    input,
    p.maxBytes,
    (native, source) => snapshotS2File({ ...native, source }),
    (native, source, signal) => createViatomS2File({ ...native, source, signal })
  );
  return oxyClassicRecordingDevice(mapping, p, classic, a);
}
function viatomS2SleepRecordingDevice(mapping, input) {
  const p = sleepRecordingPolicy(input, sleep.profile);
  if (input.native && input.native.wireFamily !== "oxy2")
    throw new ViatomError24("input");
  const a = prepareViatomFileAcquisition(
    input,
    p.maxBytes,
    (native, source) => snapshotS2File({ ...native, source }),
    (native, source, signal) => createViatomS2File({ ...native, source, signal })
  );
  return oxySleepRecordingDevice(mapping, p, sleep, a);
}
export {
  ViatomError25 as ViatomError,
  createViatomS2,
  createViatomS2File,
  openViatomS2SleepRecording,
  viatomS2Device,
  viatomS2Gatt,
  viatomS2RecordingDevice,
  viatomS2SleepRecordingDevice
};
