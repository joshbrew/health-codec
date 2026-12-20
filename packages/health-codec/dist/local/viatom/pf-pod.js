// src/local/viatom/pf-pod.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";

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
var requests = {
  "info-f0": [240, 129],
  "info-0f": [15, 131],
  serial: [240, 130],
  branch: [240, 193],
  parameters: [15, 132],
  wave: [15, 133],
  heartbeat: [15, 128]
};
function encodePcOximetryFrame(type, message, input = new Uint8Array()) {
  type = viatomBound(type, 0, 255);
  message = viatomBound(message, 0, 255);
  const body = viatomBytes(input, 0, 253), raw = new Uint8Array(body.length + 6);
  raw.set([170, 85, type, body.length + 2, message]);
  raw.set(body, 5);
  raw[raw.length - 1] = viatomPc80Crc8(raw.subarray(0, -1));
  return raw;
}
function encodePcOximetryRequest(operation, value) {
  if (!Object.hasOwn(requests, operation)) throw new ViatomError3("input");
  const [type, id] = requests[operation];
  let body = [];
  if (operation === "parameters" || operation === "wave") {
    if (typeof value !== "boolean") throw new ViatomError3("input");
    body = [value ? 1 : 0];
  } else if (operation === "heartbeat")
    body = [viatomBound(value === void 0 ? 5 : value, 0, 255)];
  else if (value !== void 0) throw new ViatomError3("input");
  return encodePcOximetryFrame(type, id, Uint8Array.from(body));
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

// src/integrations/viatom/pf-pod/codec.ts
function createViatomPfPodDecoder() {
  return createPcOximetryDecoder("pf-pod");
}
function encodeViatomPfPodRequest(operation, value) {
  return encodePcOximetryRequest(operation, value);
}
function decodeViatomPfPodInfo(input) {
  return decodePcOximetryInfo(input, "f0");
}
function decodeViatomPfPodData(frame) {
  return decodePcOximetryData(frame, "pf-pod");
}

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

// src/integrations/viatom/owned-heartbeat.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";
function createViatomHeartbeat(o) {
  let timer, stopped = false, automaticHeartbeats = 0, skippedHeartbeatTicks = 0;
  const close = () => {
    stopped = true;
    clearTimeout(timer);
    o.signal.removeEventListener("abort", close);
  };
  const schedule = () => {
    if (stopped || o.signal.aborted || o.closed() || o.intervalMs === void 0)
      return;
    timer = setTimeout(async () => {
      try {
        await o.run();
        automaticHeartbeats++;
      } catch (e) {
        if (e instanceof ViatomError5 && e.code === "busy")
          skippedHeartbeatTicks++;
        else {
          close();
          o.fail(e);
          return;
        }
      }
      schedule();
    }, o.intervalMs);
  };
  o.signal.addEventListener("abort", close, { once: true });
  void o.ready.then(schedule, close);
  return {
    close,
    stats: () => ({ automaticHeartbeats, skippedHeartbeatTicks })
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/pc-oximetry/native.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError6, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";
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

// src/integrations/viatom/pc-oximetry/native.ts
var equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
function snapshotPcOximetry(input, configuration) {
  if (!input || input.profile !== configuration.profile || !Object.hasOwn(configuration.profiles, input.model) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError7("input");
  const profile = configuration.profiles[input.model], info = viatomBytes(
    input.expectedInfoPayload,
    profile.info === "f0" ? 3 : 2,
    253
  );
  let serial;
  if (profile.serial)
    serial = viatomBytes(input.expectedSerialPayload, 2, 253);
  else if (input.expectedSerialPayload !== void 0)
    throw new ViatomError7("input");
  if (input.streams !== void 0 && (!input.streams || typeof input.streams !== "object" || Array.isArray(input.streams) || !Object.keys(input.streams).length || Object.entries(input.streams).some(
    ([k, v]) => !["parameters", "wave"].includes(k) || typeof v !== "boolean"
  )))
    throw new ViatomError7("input");
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  if (input.heartbeatIntervalMs !== void 0)
    viatomBound(input.heartbeatIntervalMs, 1e3, 6e4);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload: info,
    expectedSerialPayload: serial,
    streams: input.streams ? { ...input.streams } : void 0
  };
}
var operations = {
  61441: "info-f0",
  61442: "serial",
  61505: "branch",
  3843: "info-0f",
  3844: "parameters",
  3845: "wave",
  3840: "heartbeat"
};
function createPcOximetry(input, configuration) {
  const o = snapshotPcOximetry(input, configuration), profile = configuration.profiles[o.model], decoder = createPcOximetryDecoder(configuration.family), max = o.maxBufferedFrames ?? 128, queue = createViatomQueue(max), infoCommand = profile.info === "f0" ? 61441 : 3843;
  let info, infoResponse, serialResponse = null, index = 0, received = 0, delivered = 0, waves = 0, closing;
  const pin = (frame) => {
    const data = decodePcOximetryData(frame, configuration.family);
    if (data.kind === "info") {
      if (data.format !== profile.info || !equal(data.raw, o.expectedInfoPayload))
        throw new ViatomError7("ownership");
      info = data;
      infoResponse = frame;
    } else if (data.kind === "serial") {
      if (!profile.serial || !equal(data.raw, o.expectedSerialPayload))
        throw new ViatomError7("ownership");
      serialResponse = frame;
    } else throw new ViatomError7("format");
    return { data: structuredClone(data), frame: structuredClone(frame) };
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: profile.gatt,
    decoder,
    matches: () => true,
    validate: (frame) => {
      decodePcOximetryData(frame, configuration.family);
    },
    rejectPartialWithoutRequest: false,
    encode: (command, _sequence, body) => {
      const op = operations[command];
      if (!op) throw new ViatomError7("input");
      return encodePcOximetryRequest(
        op,
        command === 3840 ? body[0] : command === 3844 || command === 3845 ? !!body[0] : void 0
      );
    },
    onUnsolicited: (frame) => {
      if ([61441, 61442, 61505, 3843, 3844, 3845].includes(frame.command))
        return false;
      if (frame.command === 61695) throw new ViatomError7("unsupported");
      const data = decodePcOximetryData(frame, configuration.family);
      if (queue.size >= max) throw new ViatomError7("capacity");
      const entry = {
        kind: `${configuration.family}-data`,
        source: o.source,
        index: index++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt",
        ...data.kind === "wave" ? { waveStartIndex: waves } : {}
      };
      if (data.kind === "wave") waves += data.samples.length;
      queue.push(entry);
      received++;
      return true;
    },
    initialize: async (exchange) => {
      if (profile.serial) pin(await exchange(61442));
      pin(await exchange(infoCommand));
      if (o.streams?.parameters !== void 0)
        await exchange(3844, Uint8Array.of(o.streams.parameters ? 1 : 0));
      if (o.streams?.wave !== void 0)
        await exchange(3845, Uint8Array.of(o.streams.wave ? 1 : 0));
    }
  });
  async function reply(command, kind, body) {
    const frame = await session.exchange(command, body), data = decodePcOximetryData(frame, configuration.family);
    if (data.kind !== kind) throw new ViatomError7("format");
    return { data, frame };
  }
  const heartbeat = createViatomHeartbeat({
    ready: session.ready,
    signal: session.signal,
    intervalMs: o.heartbeatIntervalMs,
    closed: () => session.closed,
    run: () => session.operation(() => reply(3840, "heartbeat", Uint8Array.of(5))),
    fail: session.fail
  });
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError7("closed");
      return {
        profile: o.profile,
        model: o.model,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        serialResponse: structuredClone(serialResponse),
        identity: profile.serial ? "selected-link-info-and-serial" : "selected-link-and-info",
        requestedStreams: o.streams ? { ...o.streams } : void 0,
        automaticPolling: false,
        automaticHeartbeat: o.heartbeatIntervalMs !== void 0,
        continuity: "not-established"
      };
    },
    getInfo: () => session.operation(
      async () => pin(await session.exchange(infoCommand))
    ),
    getSerial() {
      if (!profile.serial)
        return Promise.reject(new ViatomError7("unsupported"));
      return session.operation(
        async () => pin(await session.exchange(61442))
      );
    },
    getBranch: () => session.operation(() => reply(61505, "branch")),
    setStreaming(stream, enabled) {
      if (!["parameters", "wave"].includes(stream) || typeof enabled !== "boolean")
        return Promise.reject(new ViatomError7("input"));
      return session.operation(
        () => reply(
          stream === "parameters" ? 3844 : 3845,
          "stream-ack",
          Uint8Array.of(enabled ? 1 : 0)
        )
      );
    },
    heartbeat(intervalByte = 5) {
      const value = viatomBound(intervalByte, 0, 255);
      return session.operation(
        () => reply(3840, "heartbeat", Uint8Array.of(value))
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
      queuedFrames: queue.size,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      pendingBytes: decoder.bufferedBytes,
      retainedWaveSamples: waves,
      ...heartbeat.stats()
    }),
    close() {
      if (closing) return closing;
      heartbeat.close();
      const discardedFrames = queue.clear(), partialBytes = decoder.bufferedBytes;
      return closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        discardedFrames,
        partialBytes
      }));
    }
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

// src/integrations/viatom/pf-pod/native.ts
var viatomPfPodProfiles = Object.freeze({
  "POD-2B": Object.freeze({
    sdkModelId: 35,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "POD-1": Object.freeze({
    sdkModelId: 37,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "PF-10": Object.freeze({
    sdkModelId: 57,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "PF-20": Object.freeze({
    sdkModelId: 58,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  S5W: Object.freeze({ sdkModelId: 70, gatt: pcOximetryNusGatt, info: "f0", serial: true }),
  S6W: Object.freeze({ sdkModelId: 80, gatt: pcOximetryNusGatt, info: "f0", serial: true }),
  S7W: Object.freeze({ sdkModelId: 81, gatt: pcOximetryNusGatt, info: "f0", serial: true }),
  S7BW: Object.freeze({ sdkModelId: 83, gatt: pcOximetryNusGatt, info: "f0", serial: true }),
  S6W1: Object.freeze({ sdkModelId: 84, gatt: pcOximetryNusGatt, info: "f0", serial: true }),
  "PF-10AW": Object.freeze({
    sdkModelId: 85,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "PF-10AW1": Object.freeze({
    sdkModelId: 86,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "PF-10BW": Object.freeze({
    sdkModelId: 87,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "PF-10BW1": Object.freeze({
    sdkModelId: 88,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "PF-20AW": Object.freeze({
    sdkModelId: 89,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "PF-20B": Object.freeze({
    sdkModelId: 90,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "POD-1W-WU": Object.freeze({
    sdkModelId: 140,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  }),
  "S5W-VU": Object.freeze({
    sdkModelId: 141,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true
  })
});
var pfPodConfiguration = Object.freeze({
  profile: "pf-pod-sdk139",
  family: "pf-pod",
  profiles: viatomPfPodProfiles
});
function snapshotPfPod(input) {
  return snapshotPcOximetry(input, pfPodConfiguration);
}
function createViatomPfPod(input) {
  return createPcOximetry(input, pfPodConfiguration);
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

// src/integrations/viatom/pc-oximetry/device.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";
function pcOximetryDevice(mapping, input, configuration) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["oxygenSaturation", "heartRate", "ppg", "events", "profile"].includes(
      k
    ) || v !== true
  ))
    throw new ViatomError8("input");
  const o = snapshotPcOximetry(input, configuration), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? {
          kind: `${configuration.family}-profile`,
          profile: c.metadata()
        } : c.read(),
        select: (r) => {
          if ("profile" in r) return r.profile;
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
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: `viatom/${configuration.family}-message`,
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
    id: `viatom:${configuration.profile}:${o.model}`,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_values, signal) => createPcOximetry({ ...o, signal }, configuration)
  });
}

// src/integrations/viatom/pf-pod/device.ts
function viatomPfPodDevice(mapping, input) {
  return pcOximetryDevice(mapping, snapshotPfPod(input), pfPodConfiguration);
}
export {
  ViatomError9 as ViatomError,
  createViatomPfPod,
  createViatomPfPodDecoder,
  decodeViatomPfPodData,
  decodeViatomPfPodInfo,
  encodeViatomPfPodRequest,
  viatomPfPodDevice,
  viatomPfPodProfiles
};
