// src/local/viatom/pc100.ts
import { ViatomError as ViatomError10 } from "../viatom-types.js";

// src/integrations/viatom/sdk-text.ts
function viatomSdkSignedByteText(bytes) {
  return Array.from(
    bytes,
    (n) => String.fromCharCode(n < 128 ? n : n + 65280)
  ).join("");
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

// src/integrations/viatom/pc-oximetry/codec.ts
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
var pcOximetryHexVersion = (n) => `${(n >>> 4).toString(16).toUpperCase()}.${(n & 15).toString(16).toUpperCase()}`;

// src/integrations/viatom/pc-oximetry/module.ts
function createViatomModuleDecoder(family) {
  const d = createPcOximetryDecoder(family);
  return {
    get bufferedBytes() {
      return d.bufferedBytes;
    },
    reset: () => d.reset(),
    finish: () => d.finish(),
    push(bytes) {
      return d.push(bytes).map((f) => ({
        family,
        command: f.typeRaw,
        parameterRaw: f.messageRaw,
        declaredLength: f.lengthRaw,
        payload: f.payload,
        raw: f.raw
      }));
    }
  };
}

// src/integrations/viatom/packed-bp.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";
function projectViatomPackedBp(raw) {
  if (raw.length < 5) throw new ViatomError4("format");
  return {
    kind: "blood-pressure",
    raw,
    systolicRaw: (raw[0] & 127) << 8 | raw[1],
    meanRaw: raw[2],
    diastolicRaw: raw[3],
    pulseRate: raw[4],
    flagsRaw: raw[0],
    irregularPulseRaw: raw[0] >>> 7,
    extensions: raw.slice(5),
    pressureUnit: "unestablished"
  };
}

// src/integrations/viatom/pc100/codec.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";
var createViatomPc100Decoder = () => createViatomModuleDecoder("pc100");
function encodeViatomPc100Request(operation) {
  const table = {
    identity: [255, 1],
    "native-id": [255, 16],
    info: [81, 1],
    "bp-unit": [69, 2],
    "bp-start": [64, 1],
    "bp-stop": [64, 2]
  };
  if (!Object.hasOwn(table, operation)) throw new ViatomError5("input");
  const [command, parameter] = table[operation];
  return encodePcOximetryFrame(command, parameter);
}
var version = pcOximetryHexVersion;
function decodeViatomPc100Info(input) {
  const raw = viatomBytes(input, 0, 253);
  if (raw.length !== 3) throw new ViatomError5("format");
  const level = raw[2] & 7, charging = raw[2] >>> 4 & 3;
  return {
    kind: "info",
    raw,
    softwareByte: raw[0],
    hardwareByte: raw[1],
    softwareVersion: version(raw[0]),
    hardwareVersion: version(raw[1]),
    versionEncoding: "hex-nibble-text",
    flagsRaw: raw[2],
    batteryLevelRaw: level,
    batteryPercentRange: level < 4 ? [level * 25, (level + 1) * 25] : null,
    chargingRaw: charging,
    charging: ["not-charging", "charging", "complete"][charging] ?? null
  };
}
function decodeViatomPc100Data(frame) {
  if (!frame || frame.family !== "pc100") throw new ViatomError5("input");
  const cmd = viatomBound(frame.command, 0, 255), parameter = viatomBound(frame.parameterRaw, 0, 255), raw = viatomBytes(frame.payload, 0, 253), min = (n) => {
    if (raw.length < n) throw new ViatomError5("format");
  };
  if (cmd === 255 && parameter === 1) {
    const sdkText = viatomSdkSignedByteText(raw);
    return {
      kind: "identity",
      raw,
      sdkText,
      serial: sdkText.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "")
    };
  }
  if (cmd === 255 && parameter === 16) {
    min(2);
    let value = 0;
    for (let i = 0; i < raw.length; i++) value |= raw[i] << (i * 8 & 31);
    return {
      kind: "native-id",
      raw,
      sdkValueSigned: value,
      valueRaw: value >>> 0
    };
  }
  if (cmd === 81)
    return raw.length === 3 ? decodeViatomPc100Info(raw) : {
      kind: "finger-out-report",
      raw,
      interpretation: "sdk-non3byte-info-notification"
    };
  if (cmd === 83) {
    min(5);
    const pulse = raw[1] | raw[2] << 8;
    return {
      kind: "oxygen",
      raw,
      spo2: raw[0],
      spo2Invalid: raw[0] === 0,
      spo2OutsideDocumentedRange: raw[0] > 100,
      pulseRate: pulse,
      pulseInvalid: pulse === 0,
      pulseOutsideDocumentedRange: pulse > 511,
      perfusionIndexRaw: raw[3],
      perfusionIndexPercent: raw[3] / 10,
      perfusionIndexInvalid: raw[3] === 0,
      flagsRaw: raw[4],
      detecting: !!(raw[4] & 2),
      scanning: !!(raw[4] & 4),
      extensions: raw.slice(5),
      documentedNominalRateHz: 1
    };
  }
  if (cmd === 82) {
    const w = projectViatomByteWave(raw);
    return {
      kind: "wave",
      raw,
      sourceSamples: w.sourceSamples,
      samples: w.samples,
      highBits: w.highBits,
      sdkInvertedSamples: w.samples.map((n) => 127 - n),
      unit: "native-count",
      documentedNominalRateHz: 50,
      cadenceVerified: false
    };
  }
  if (cmd === 67 && parameter === 1) return projectViatomPackedBp(raw);
  if (cmd === 67 && parameter === 2) {
    min(1);
    const code = raw[0] & 15;
    return {
      kind: "blood-pressure-error",
      raw,
      flagsRaw: raw[0],
      errorTypeRaw: raw[0] >>> 7,
      codeRaw: code,
      interpretation: {
        1: "inflate-timeout",
        2: "overpressure",
        3: "pulse-not-detected",
        4: "motion",
        5: "measurement-failed",
        6: "leak",
        15: "low-battery"
      }[code] ?? null,
      extensions: raw.slice(1)
    };
  }
  if (cmd === 66) {
    min(2);
    return {
      kind: "blood-pressure-progress",
      raw,
      flagsRaw: raw[0],
      pulseSignal: raw[0] >>> 4 & 1,
      pressureRaw: (raw[0] & 15) << 8 | raw[1],
      pressureUnit: "unestablished",
      extensions: raw.slice(2)
    };
  }
  if (cmd === 69 && parameter === 2) {
    min(1);
    return {
      kind: "bp-unit",
      raw,
      valueRaw: raw[0],
      unitMapping: "unestablished",
      extensions: raw.slice(1)
    };
  }
  const module = {
    64: "blood-pressure",
    80: "oxygen",
    112: "temperature",
    224: "glucose"
  }[cmd];
  if (module)
    return {
      kind: "module-state",
      module,
      stateRaw: parameter,
      state: parameter === 1 ? "start-report" : parameter === 2 ? "end-report" : module === "blood-pressure" && parameter === 4 ? "calibration-report" : null,
      raw
    };
  const statusModule = {
    65: "blood-pressure",
    84: "oxygen",
    113: "temperature",
    225: "glucose"
  }[cmd];
  if (statusModule) {
    const full = statusModule !== "blood-pressure";
    min(full ? 3 : 1);
    return {
      kind: "module-status",
      module: statusModule,
      raw,
      statusRaw: raw[0],
      softwareVersion: full ? version(raw[1]) : null,
      hardwareVersion: full ? version(raw[2]) : null,
      extensions: raw.slice(full ? 3 : 1)
    };
  }
  if (cmd === 226) {
    min(3);
    return {
      kind: "module-result",
      module: "glucose",
      raw,
      flagsRaw: raw[0],
      sdkTypeRaw: (raw[0] & 128) >>> 4,
      unitCodeRaw: raw[0] & 15,
      valueRaw: raw[1] | raw[2] << 8,
      units: "unestablished",
      extensions: raw.slice(3)
    };
  }
  if (cmd === 114) {
    min(3);
    return {
      kind: "module-result",
      module: "temperature",
      raw,
      flagsRaw: raw[0],
      statusRaw: (raw[0] & 96) >>> 5,
      wordRaw: raw[1] << 8 | raw[2],
      valueRaw: (raw[1] & 15) << 8 | raw[2],
      units: "unestablished",
      extensions: raw.slice(3)
    };
  }
  return { kind: "opaque", command: cmd, parameterRaw: parameter, raw };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/pc100/native.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError7, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError6("capacity");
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
    throw new ViatomError7("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError7("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError7("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError7 ? e : new ViatomError7("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError7(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError7("transport");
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
            failure ??= new ViatomError7("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError7(o.signal?.aborted ? "aborted" : "closed")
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
      if (!o.matches(stamped, r.sequence)) throw new ViatomError7("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError7("ownership");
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
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError7("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError7("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError7("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError7("ownership");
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
          reject(failure ?? new ViatomError7("closed"));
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
    if (request) throw new ViatomError7("busy");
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
    if (request) throw new ViatomError7("busy");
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
          Error: ViatomError7
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError7("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError7("input");
    if (owners.has(link)) throw new ViatomError7("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError7("input");
    if (link.closed) throw new ViatomError7("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError7("ownership");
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
      failure ?? new ViatomError7(o.signal?.aborted ? "aborted" : "closed")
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
    if (busy) throw new ViatomError7("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError7("aborted"));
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

// src/integrations/viatom/pc-oximetry/gatt.ts
var pcOximetryNusGatt = Object.freeze({
  service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
  command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e",
  response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
var pcOximetryFffGatt = Object.freeze({
  service: "0000fff0-0000-1000-8000-00805f9b34fb",
  command: "0000fff2-0000-1000-8000-00805f9b34fb",
  response: "0000fff1-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
var viatomFfeGatt = Object.freeze({
  service: "0000ffe0-0000-1000-8000-00805f9b34fb",
  command: "0000fff2-0000-1000-8000-00805f9b34fb",
  response: "0000ffe4-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});

// src/integrations/viatom/pc100/native.ts
var viatomPc100Gatt = pcOximetryFffGatt;
function snapshotPc100(input) {
  if (!input || input.profile !== "pc100-sdk139" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError8("input");
  const expectedIdentityPayload = viatomBytes(
    input.expectedIdentityPayload,
    0,
    253
  ), expectedNativeIdPayload = viatomBytes(
    input.expectedNativeIdPayload,
    2,
    253
  ), expectedInfoPayload = viatomBytes(input.expectedInfoPayload, 3, 3);
  decodeViatomPc100Info(expectedInfoPayload);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedIdentityPayload,
    expectedNativeIdPayload,
    expectedInfoPayload
  };
}
function createViatomPc100(input) {
  const o = snapshotPc100(input), decoder = createViatomPc100Decoder(), capacity = o.maxBufferedFrames ?? 128, budget = o.maxBufferedBytes ?? 1048576, queue = createViatomQueue(
    capacity
  );
  let identity, nativeId, info;
  const responses = [];
  let parameter, received = 0, delivered = 0, discarded = 0, queuedBytes = 0, waves = 0, closing;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const pin = (frame) => {
    const data = decodeViatomPc100Data(frame), expected = data.kind === "identity" ? o.expectedIdentityPayload : data.kind === "native-id" ? o.expectedNativeIdPayload : data.kind === "info" ? o.expectedInfoPayload : null;
    if (!expected || expected.length !== frame.payload.length || frame.payload.some((b, i) => b !== expected[i]))
      throw new ViatomError8("ownership");
    if (data.kind === "identity") {
      identity = data;
      responses[0] = frame;
    } else if (data.kind === "native-id") {
      nativeId = data;
      responses[1] = frame;
    } else if (data.kind === "info") {
      info = data;
      responses[2] = frame;
    }
  };
  const table = {
    identity: [255, 1],
    "native-id": [255, 16],
    info: [81, void 0],
    "bp-unit": [69, 2],
    "bp-start": [64, 1],
    "bp-stop": [64, 2]
  };
  const query = async (exchange, op) => {
    const [command, selector] = table[op];
    parameter = selector;
    try {
      return await exchange(
        command,
        Uint8Array.of(Object.keys(table).indexOf(op))
      );
    } finally {
      parameter = void 0;
    }
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomPc100Gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    matches: (f) => parameter === void 0 || f.parameterRaw === parameter,
    encode: (command, _seq, body) => {
      const op = Object.keys(table)[body[0]];
      if (!op || table[op][0] !== command) throw new ViatomError8("input");
      return encodeViatomPc100Request(op);
    },
    validate: (frame) => {
      const d = decodeViatomPc100Data(frame);
      if (d.kind === "identity" || d.kind === "native-id" || d.kind === "info")
        pin(frame);
    },
    onUnsolicited: (frame) => {
      if (frame.command === 255 || frame.command === 69 && frame.parameterRaw === 2)
        return false;
      const data = decodeViatomPc100Data(frame);
      if (data.kind === "info") return false;
      const extra = data.kind === "wave" ? 4 * data.samples.length : "extensions" in data ? data.extensions.length : 0, charge = frame.raw.length + frame.payload.length + data.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError8("capacity");
      queue.push({
        charge,
        reading: {
          kind: "pc100-data",
          source: o.source,
          index: received,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
          clockBasis: "host-receipt",
          ...data.kind === "wave" ? { waveStartIndex: waves } : {}
        }
      });
      received++;
      queuedBytes += charge;
      if (data.kind === "wave") waves += data.samples.length;
      return true;
    },
    initialize: async (exchange) => {
      for (const op of ["identity", "native-id", "info"]) {
        const frame = await query(exchange, op);
        if (decodeViatomPc100Data(frame).kind === "finger-out-report")
          throw new ViatomError8("device", 81);
      }
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const metadata = () => {
    if (!identity || !nativeId || !info) throw new ViatomError8("closed");
    return {
      profile: o.profile,
      model: "PC-100",
      sdkModelId: 17,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-three-native-pins",
      nativeIdentity: structuredClone(identity),
      nativeId: structuredClone(nativeId),
      info: structuredClone(info),
      responses: structuredClone(responses),
      automaticClockSync: false,
      automaticPolling: false,
      automaticMeasurementStart: false,
      continuity: "not-established"
    };
  };
  async function typed(op, kind) {
    const frame = await query(session.exchange, op), data = decodeViatomPc100Data(frame);
    if (data.kind !== kind) throw new ViatomError8("device", frame.parameterRaw);
    return { data, frame };
  }
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata,
    getInfo: () => session.operation(async () => {
      for (const op of ["identity", "native-id", "info"]) {
        const f = await query(session.exchange, op);
        if (decodeViatomPc100Data(f).kind === "finger-out-report")
          throw new ViatomError8("device", 81);
      }
      return metadata();
    }),
    getBpUnit: () => session.operation(() => typed("bp-unit", "bp-unit")),
    startBloodPressure: () => session.operation(() => typed("bp-start", "module-state")),
    stopBloodPressure: () => session.operation(() => typed("bp-stop", "module-state")),
    async read() {
      await session.ready;
      session.check();
      const s = queue.shift();
      if (!s) return null;
      queuedBytes -= s.charge;
      delivered++;
      return s.reading;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      discardedFrames: discarded,
      pendingBytes: decoder.bufferedBytes,
      retainedWaveSamples: waves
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

// src/integrations/viatom/pc100/device.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";
function viatomPc100Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "bloodPressure",
      "oxygenSaturation",
      "heartRate",
      "ppg",
      "events",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError9("input");
  const o = snapshotPc100(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? {
          kind: "pc100-profile",
          source: o.source,
          profile: c.metadata()
        } : c.read(),
        select: (r) => {
          if (r.kind === "pc100-profile") return r.profile;
          const d = r.data;
          if (key === "bloodPressure")
            return d.kind === "blood-pressure" || d.kind === "blood-pressure-error" || d.kind === "blood-pressure-progress" ? d : void 0;
          if (key === "oxygenSaturation")
            return d.kind === "oxygen" ? {
              values: Uint8Array.of(d.spo2),
              invalid: Uint8Array.of(+d.spo2Invalid),
              outsideDocumentedRange: Uint8Array.of(
                +d.spo2OutsideDocumentedRange
              ),
              unit: "%",
              parameters: d,
              clockBasis: "host-receipt"
            } : void 0;
          if (key === "heartRate")
            return d.kind === "oxygen" || d.kind === "blood-pressure" ? {
              values: Uint16Array.of(d.pulseRate),
              unit: "bpm",
              origin: d.kind === "oxygen" ? "oxygen" : "blood-pressure",
              native: d,
              clockBasis: "host-receipt",
              documentedNominalRateHz: d.kind === "oxygen" ? 1 : null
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
                      system: "viatom/pc100-message",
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
    id: "viatom:pc100",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomPc100({ ...o, signal })
  });
}
export {
  ViatomError10 as ViatomError,
  createViatomPc100,
  createViatomPc100Decoder,
  decodeViatomPc100Data,
  decodeViatomPc100Info,
  encodeViatomPc100Request,
  viatomPc100Device,
  viatomPc100Gatt
};
