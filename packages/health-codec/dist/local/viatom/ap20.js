// src/local/viatom/ap20.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";

// src/integrations/viatom/ap20/codec.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";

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

// src/integrations/viatom/pc-oximetry/codec.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";

// src/integrations/viatom/pc80/codec.ts
import { ViatomError as ViatomError2 } from "../viatom-types.js";
function viatomPc80Crc8(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new ViatomError2("input");
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? crc >>> 1 ^ 140 : crc >>> 1;
  }
  return crc;
}

// src/integrations/viatom/pc-oximetry/codec.ts
function encodePcOximetryFrame(type, message, input = new Uint8Array()) {
  type = viatomBound(type, 0, 255);
  message = viatomBound(message, 0, 255);
  const body = viatomBytes(input, 0, 253), raw = new Uint8Array(body.length + 6);
  raw.set([170, 85, type, body.length + 2, message]);
  raw.set(body, 5);
  raw[raw.length - 1] = viatomPc80Crc8(raw.subarray(0, -1));
  return raw;
}
function createPcOximetryDecoder(family) {
  const scratch = new Uint8Array(259);
  let used = 0, need = 6, failed = false, frames = 0, ended = false;
  return {
    push(input) {
      if (failed || ended) throw new ViatomError3("closed");
      try {
        const bytes = viatomBytes(input, 0, 1048576), out = [];
        for (const byte of bytes) {
          if (used === 0 && byte !== 170 || used === 1 && byte !== 85)
            throw new ViatomError3("format");
          scratch[used++] = byte;
          if (used === 4) {
            if (scratch[3] < 2) throw new ViatomError3("format");
            need = 4 + scratch[3];
          }
          if (used === need) {
            if (out.length === 256) throw new ViatomError3("capacity");
            const raw = scratch.slice(0, need);
            if (viatomPc80Crc8(raw.subarray(0, -1)) !== raw[need - 1])
              throw new ViatomError3("format");
            out.push({
              family,
              command: raw[2] << 8 | raw[4],
              typeRaw: raw[2],
              messageRaw: raw[4],
              lengthRaw: raw[3],
              payload: raw.slice(5, -1),
              raw
            });
            frames++;
            used = 0;
            need = 6;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    get bufferedBytes() {
      return used;
    },
    /** Erase retained partial bytes and reset the bounded parser for explicit reuse. */
    reset() {
      scratch.fill(0);
      used = 0;
      need = 6;
      failed = false;
      frames = 0;
      ended = false;
    },
    finish() {
      if (failed || ended) throw new ViatomError3("closed");
      if (used) {
        failed = true;
        throw new ViatomError3("format");
      }
      ended = true;
      return { frames };
    }
  };
}
var version = (n) => `${n >>> 4}.${n & 15}`;
var ascii = (b) => b.every((n) => n >= 32 && n <= 126) ? String.fromCharCode(...b) : null;
function decodePcOximetryInfo(input, format) {
  if (format !== "f0" && format !== "0f") throw new ViatomError3("input");
  const raw = viatomBytes(input, format === "f0" ? 3 : 2, 253), offset = format === "f0" ? 3 : 2, softwareBytes = raw.slice(0, offset - 1), nameBytes = raw.slice(offset);
  return {
    kind: "info",
    format,
    raw,
    softwareBytes,
    hardwareByte: raw[offset - 1],
    softwareVersion: Array.from(softwareBytes, version).join("."),
    hardwareVersion: version(raw[offset - 1]),
    nameBytes,
    deviceName: ascii(nameBytes),
    sdkDeviceName: Array.from(
      nameBytes,
      (n) => String.fromCharCode(n < 128 ? n : n + 65280)
    ).join("")
  };
}
var pcOximetryHexVersion = (n) => `${(n >>> 4).toString(16).toUpperCase()}.${(n & 15).toString(16).toUpperCase()}`;
function decodePcOximetryHexInfo(input) {
  const base = decodePcOximetryInfo(input, "f0"), version2 = pcOximetryHexVersion;
  return {
    ...base,
    format: "f0",
    versionEncoding: "hex-nibble-text",
    softwareVersion: Array.from(base.softwareBytes, version2).join("."),
    hardwareVersion: version2(base.hardwareByte)
  };
}
function decodePcOximetryData(frame, family) {
  if (!frame || frame.family !== family) throw new ViatomError3("input");
  const type = viatomBound(frame.typeRaw, 0, 255), id = viatomBound(frame.messageRaw, 0, 255);
  if (frame.command !== (type << 8 | id)) throw new ViatomError3("input");
  const raw = viatomBytes(frame.payload, 0, 253), min = (n) => {
    if (raw.length < n) throw new ViatomError3("format");
  };
  if (type === 240) {
    if (id === 1) return decodePcOximetryInfo(raw, "f0");
    if (id === 2 || id === 65) {
      return {
        kind: id === 2 ? "serial" : "branch",
        raw,
        printableAscii: ascii(raw)
      };
    }
    if (id === 3) {
      min(1);
      return {
        kind: "battery",
        raw,
        quarterRaw: raw[0],
        percentRange: raw[0] < 4 ? [raw[0] * 25, (raw[0] + 1) * 25] : null
      };
    }
  }
  if (type === 15) {
    if (id === 3) return decodePcOximetryInfo(raw, "0f");
    if (id === 1) {
      min(6);
      const pulseRate = raw[1] | raw[2] << 8;
      return {
        kind: "parameters",
        raw,
        spo2: raw[0],
        spo2Invalid: raw[0] === 0,
        spo2OutsideDocumentedRange: raw[0] > 100,
        pulseRate,
        pulseInvalid: pulseRate === 0,
        pulseOutsideDocumentedRange: pulseRate > 511,
        perfusionIndexRaw: raw[3],
        perfusionIndexPercent: raw[3] / 10,
        perfusionIndexInvalid: raw[3] === 0,
        probeOff: !!(raw[4] & 2),
        pulseSearching: !!(raw[4] & 4),
        flagsRaw: raw[4],
        batteryFlagsRaw: raw[5],
        batteryQuarter: raw[5] >>> 6,
        documentedNominalRateHz: 1
      };
    }
    if (id === 2) {
      min(5);
      return {
        kind: "wave",
        raw,
        ...projectViatomFiveByteWave(raw),
        unit: "native-count",
        documentedNominalRateHz: 50,
        cadenceVerified: false
      };
    }
    if (id === 33) {
      min(4);
      return {
        kind: "working-status",
        raw,
        modeRaw: raw[0],
        stepRaw: raw[1],
        parameter1Raw: raw[2],
        parameter2Raw: raw[3],
        mode: {
          1: "spot-check",
          2: "continuous",
          3: "menu"
        }[raw[0]] ?? null,
        interpretation: "native-mode-dependent"
      };
    }
    if (id === 32) {
      min(4);
      const wordBytes = raw.length >= 8 ? 4 : 2, view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), redRaw = wordBytes === 4 ? view.getUint32(4, true) : view.getUint16(0, true), infraredRaw = wordBytes === 4 ? view.getUint32(0, true) : view.getUint16(2, true);
      return {
        kind: "optical-frequency",
        raw,
        wordBytes,
        redRaw,
        infraredRaw,
        sdkRedSigned: wordBytes === 4 ? redRaw | 0 : redRaw,
        sdkInfraredSigned: wordBytes === 4 ? infraredRaw | 0 : infraredRaw,
        unit: "native",
        extensions: raw.slice(wordBytes * 2)
      };
    }
    if (id === 0) return { kind: "heartbeat", raw };
    if (id === 4 || id === 5)
      return {
        kind: "stream-ack",
        stream: id === 4 ? "parameters" : "wave",
        raw
      };
  }
  return { kind: "opaque", typeRaw: type, messageRaw: id, raw };
}

// src/integrations/viatom/ap20/codec.ts
var createViatomAp20Decoder = () => createPcOximetryDecoder("ap20");
function encodeViatomAp20Request(operation, value) {
  const table = {
    info: [240, 129],
    serial: [240, 130],
    battery: [240, 131],
    config: [15, 145],
    oxygenParameters: [15, 132],
    oxygenWave: [15, 133],
    breathParameters: [45, 131],
    breathWave: [45, 132]
  };
  if (!Object.hasOwn(table, operation)) throw new ViatomError4("input");
  let body = new Uint8Array();
  if (operation.endsWith("Parameters") || operation.endsWith("Wave")) {
    if (typeof value !== "boolean") throw new ViatomError4("input");
    body = Uint8Array.of(value ? 1 : 0);
  } else if (operation === "config") {
    if (typeof value !== "number" || ![0, 1, 2, 3, 4].includes(value))
      throw new ViatomError4("input");
    if (value === 0) return encodePcOximetryFrame(240, 132);
    body = Uint8Array.of(value);
  } else if (value !== void 0) throw new ViatomError4("input");
  const [type, message] = table[operation];
  return encodePcOximetryFrame(type, message, body);
}
function decodeViatomAp20Info(input) {
  return decodePcOximetryHexInfo(input);
}
function decodeViatomAp20Data(frame) {
  if (!frame || frame.family !== "ap20") throw new ViatomError4("input");
  const type = viatomBound(frame.typeRaw, 0, 255), id = viatomBound(frame.messageRaw, 0, 255);
  if (frame.command !== (type << 8 | id)) throw new ViatomError4("input");
  const raw = viatomBytes(frame.payload, 0, 253), min = (n) => {
    if (raw.length < n) throw new ViatomError4("format");
  };
  if (type === 240 && id === 1) return decodeViatomAp20Info(raw);
  if (type === 240 && id === 2)
    return {
      kind: "serial",
      raw,
      printableAscii: raw.every((n) => n >= 32 && n <= 126) ? String.fromCharCode(...raw) : null,
      sdkText: Array.from(
        raw,
        (n) => String.fromCharCode(n < 128 ? n : n + 65280)
      ).join("")
    };
  if (type === 240 && id === 3) {
    min(1);
    let value = 0;
    for (let i = 0; i < raw.length; i++) value |= raw[i] << (i * 8 & 31);
    const unsigned = value >>> 0;
    return {
      kind: "battery",
      raw,
      sdkValueSigned: value,
      valueRaw: unsigned,
      percentRange: unsigned < 4 ? [unsigned * 25, (unsigned + 1) * 25] : null
    };
  }
  if (type === 15 && (id === 1 || id === 2)) {
    const d = decodePcOximetryData(frame, "ap20");
    if (d.kind === "parameters") return d;
    if (d.kind === "wave")
      return { ...d, sdkInvertedSamples: d.samples.map((n) => 127 - n) };
    throw new ViatomError4("format");
  }
  if (type === 45 && id === 2) {
    min(2);
    return {
      kind: "breath-parameters",
      raw,
      respirationRate: raw[0],
      respirationInvalid: raw[0] === 0,
      respirationOutsideDocumentedRange: raw[0] < 6 || raw[0] > 60,
      flagsRaw: raw[1],
      signRaw: raw[1] & 1,
      noBreathing: !!(raw[1] & 1),
      extensions: raw.slice(2),
      unit: "breaths/min",
      documentedNominalRateHz: 1
    };
  }
  if (type === 45 && id === 1) {
    min(4);
    const flowRaw = raw[0] | raw[1] << 8, snoreRaw = raw[2] | raw[3] << 8;
    return {
      kind: "breath-wave",
      raw,
      flowBytes: raw.slice(0, 2),
      snoreBytes: raw.slice(2, 4),
      flowRaw,
      snoreRaw,
      flowOutsideDocumentedRange: flowRaw > 4095,
      snoreOutsideDocumentedRange: snoreRaw > 4095,
      extensions: raw.slice(4),
      unit: "native-count",
      documentedNominalRateHz: 50,
      cadenceVerified: false
    };
  }
  if (type === 240 && id === 4 || type === 15 && id === 17) {
    const backlight = type === 240;
    min(backlight ? 1 : 2);
    const selector = backlight ? 0 : raw[0], value = raw[backlight ? 0 : 1];
    const settings = [
      "backlight",
      "alarm-switch",
      "spo2-low",
      "pulse-low",
      "pulse-high"
    ];
    const ranges = [
      [0, 5],
      [0, 1],
      [85, 99],
      [30, 99],
      [100, 250]
    ];
    const range = ranges[selector] ?? null;
    return {
      kind: "config",
      raw,
      typeRaw: selector,
      valueRaw: value,
      setting: settings[selector] ?? null,
      documentedRange: range,
      outsideDocumentedRange: range ? value < range[0] || value > range[1] : null,
      extensions: raw.slice(backlight ? 1 : 2)
    };
  }
  if (type === 15 && (id === 4 || id === 5) || type === 45 && (id === 3 || id === 4))
    return {
      kind: "stream-ack",
      stream: type === 15 ? id === 4 ? "oxygenParameters" : "oxygenWave" : id === 3 ? "breathWave" : "breathParameters",
      raw
    };
  return { kind: "opaque", typeRaw: type, messageRaw: id, raw };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/ap20/native.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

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

// src/integrations/viatom/ap20/native.ts
var viatomAp20Gatt = Object.freeze({
  service: "0000ffb0-0000-1000-8000-00805f9b34fb",
  command: "0000ffb2-0000-1000-8000-00805f9b34fb",
  response: "0000ffb2-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
var viatomAp20Profiles = Object.freeze({
  "AP-20": Object.freeze({ sdkModelId: 41, gatt: viatomAp20Gatt }),
  "AP-20-WPS": Object.freeze({ sdkModelId: 100, gatt: viatomAp20Gatt })
});
var feeds = {
  oxygenParameters: 3844,
  oxygenWave: 3845,
  breathParameters: 11524,
  breathWave: 11523
};
function snapshotAp20(input) {
  if (!input || input.profile !== "ap20-sdk139" || !Object.hasOwn(viatomAp20Profiles, input.model) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError7("input");
  const expectedInfoPayload = viatomBytes(input.expectedInfoPayload, 3, 253), expectedSerialPayload = viatomBytes(input.expectedSerialPayload, 1, 253);
  decodeViatomAp20Info(expectedInfoPayload);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (input.streams !== void 0 && (!input.streams || typeof input.streams !== "object" || Array.isArray(input.streams) || !Object.keys(input.streams).length || Object.entries(input.streams).some(
    ([k, v]) => !Object.hasOwn(feeds, k) || typeof v !== "boolean"
  )))
    throw new ViatomError7("input");
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    expectedSerialPayload,
    streams: input.streams ? { ...input.streams } : void 0
  };
}
function createViatomAp20(input) {
  const o = snapshotAp20(input), decoder = createViatomAp20Decoder(), capacity = o.maxBufferedFrames ?? 128, budget = o.maxBufferedBytes ?? 1048576, queue = createViatomQueue(
    capacity
  );
  let info, infoResponse, serialResponse, received = 0, delivered = 0, waves = 0, breathWaves = 0, queuedBytes = 0, discardedFrames = 0, closing;
  const pin = (frame) => {
    const data = decodeViatomAp20Data(frame), expected = data.kind === "info" ? o.expectedInfoPayload : data.kind === "serial" ? o.expectedSerialPayload : null;
    if (!expected || frame.payload.length !== expected.length || frame.payload.some((b, i) => b !== expected[i]))
      throw new ViatomError7("ownership");
    if (data.kind === "info") {
      info = data;
      infoResponse = frame;
    } else serialResponse = frame;
    return { data: structuredClone(data), frame: structuredClone(frame) };
  };
  const operations = {
    61441: "info",
    61442: "serial",
    61443: "battery",
    3857: "config",
    3844: "oxygenParameters",
    3845: "oxygenWave",
    11523: "breathWave",
    11524: "breathParameters",
    61444: "config"
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomAp20Profiles[o.model].gatt,
    decoder,
    matches: () => true,
    validate: (frame) => {
      decodeViatomAp20Data(frame);
    },
    rejectPartialWithoutRequest: false,
    encode: (command, _seq, body) => {
      const op = operations[command];
      if (!op) throw new ViatomError7("input");
      return encodeViatomAp20Request(
        op,
        op === "config" ? command === 61444 ? 0 : body[0] : Object.hasOwn(feeds, op) ? !!body[0] : void 0
      );
    },
    onUnsolicited: (frame) => {
      if (frame.typeRaw === 255 || frame.command === 61695)
        throw new ViatomError7("unsupported");
      if ([
        61441,
        61442,
        61443,
        61444,
        61445,
        3857,
        3858,
        3847,
        3844,
        3845,
        11523,
        11524
      ].includes(frame.command))
        return false;
      const data = decodeViatomAp20Data(frame);
      const extra = data.kind === "wave" ? 20 + data.extensions.length : data.kind === "breath-wave" ? 4 + data.extensions.length : data.kind === "breath-parameters" ? data.extensions.length : 0;
      const charge = frame.raw.length + frame.payload.length + data.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError7("capacity");
      queue.push({
        charge,
        reading: {
          kind: "ap20-data",
          source: o.source,
          index: received,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
          clockBasis: "host-receipt",
          ...data.kind === "wave" ? { waveStartIndex: waves } : {},
          ...data.kind === "breath-wave" ? { breathWaveStartIndex: breathWaves } : {}
        }
      });
      queuedBytes += charge;
      received++;
      if (data.kind === "wave") waves += data.samples.length;
      if (data.kind === "breath-wave") breathWaves++;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(61442));
      pin(await exchange(61441));
      for (const stream of Object.keys(feeds))
        if (o.streams?.[stream] !== void 0)
          await exchange(
            feeds[stream],
            Uint8Array.of(o.streams[stream] ? 1 : 0)
          );
    }
  });
  const clear = () => {
    discardedFrames += queue.clear();
    queuedBytes = 0;
  };
  session.signal.addEventListener("abort", clear, { once: true });
  async function query(command, kind, body) {
    const frame = await session.exchange(command, body), data = decodeViatomAp20Data(frame);
    if (data.kind !== kind) throw new ViatomError7("format");
    return { data, frame };
  }
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info || !serialResponse) throw new ViatomError7("closed");
      return {
        profile: o.profile,
        model: o.model,
        sdkModelId: viatomAp20Profiles[o.model].sdkModelId,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        serialResponse: structuredClone(serialResponse),
        identity: "selected-link-info-and-serial",
        requestedStreams: o.streams ? { ...o.streams } : void 0,
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established"
      };
    },
    getInfo: () => session.operation(
      async () => pin(
        await session.exchange(61441)
      )
    ),
    getSerial: () => session.operation(
      async () => pin(await session.exchange(61442))
    ),
    getBattery: () => session.operation(() => query(61443, "battery")),
    getConfig(type) {
      if (![0, 1, 2, 3, 4].includes(type))
        return Promise.reject(new ViatomError7("input"));
      return session.operation(async () => {
        const r = await query(
          type === 0 ? 61444 : 3857,
          "config",
          Uint8Array.of(type)
        );
        if (r.data.typeRaw !== type) throw new ViatomError7("ownership");
        return r;
      });
    },
    setStreaming(stream, enabled) {
      if (!Object.hasOwn(feeds, stream) || typeof enabled !== "boolean")
        return Promise.reject(new ViatomError7("input"));
      return session.operation(
        () => query(feeds[stream], "stream-ack", Uint8Array.of(enabled ? 1 : 0))
      );
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) {
        delivered++;
        queuedBytes -= r.charge;
      }
      return r?.reading ?? null;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      retainedWaveSamples: waves,
      retainedBreathWaveSamples: breathWaves,
      queuedBytes,
      discardedFrames,
      pendingBytes: decoder.bufferedBytes
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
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

// src/integrations/viatom/ap20/device.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";
function viatomAp20Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "oxygenSaturation",
      "heartRate",
      "ppg",
      "respiration",
      "events",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError8("input");
  const o = snapshotAp20(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? { kind: "ap20-profile", profile: c.metadata() } : c.read(),
        select: (r) => {
          if (r.kind === "ap20-profile") return r.profile;
          const d = r.data;
          if (key === "oxygenSaturation" || key === "heartRate") {
            if (d.kind !== "parameters") return;
            const oxygen = key === "oxygenSaturation";
            return {
              values: oxygen ? Uint8Array.of(d.spo2) : Uint16Array.of(d.pulseRate),
              invalid: Uint8Array.of(
                (oxygen ? d.spo2Invalid : d.pulseInvalid) ? 1 : 0
              ),
              outsideDocumentedRange: Uint8Array.of(
                (oxygen ? d.spo2OutsideDocumentedRange : d.pulseOutsideDocumentedRange) ? 1 : 0
              ),
              unit: oxygen ? "%" : "bpm",
              parameters: d,
              clockBasis: "host-receipt",
              documentedNominalRateHz: 1
            };
          }
          if (key === "ppg")
            return d.kind === "wave" ? {
              ...d,
              startIndex: r.waveStartIndex,
              clockBasis: "host-retained-sample-index",
              continuity: "not-established"
            } : void 0;
          if (key === "respiration") {
            if (d.kind === "breath-parameters")
              return { ...d, clockBasis: "host-receipt" };
            if (d.kind === "breath-wave")
              return {
                ...d,
                startIndex: r.breathWaveStartIndex,
                clockBasis: "host-retained-sample-index",
                continuity: "not-established"
              };
            return;
          }
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/ap20-message",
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
    id: `viatom:ap20:${o.model}`,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_v, signal) => createViatomAp20({ ...o, signal })
  });
}
export {
  ViatomError9 as ViatomError,
  createViatomAp20,
  createViatomAp20Decoder,
  decodeViatomAp20Data,
  decodeViatomAp20Info,
  encodeViatomAp20Request,
  viatomAp20Device,
  viatomAp20Gatt,
  viatomAp20Profiles
};
