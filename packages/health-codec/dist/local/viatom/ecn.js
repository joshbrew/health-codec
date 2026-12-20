// src/integrations/viatom/ecn/codec.ts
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
    throw new ViatomError("input");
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
    throw new ViatomError("input");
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
      if (failed) throw new ViatomError("closed");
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
              throw new ViatomError("format");
            const length = buffer[5] | buffer[6] << 8;
            if (length > limit) throw new ViatomError("capacity");
            expected = length + 8;
            continue;
          }
          const raw = buffer.slice(0, used);
          if (viatomCrc8(raw.subarray(0, -1)) !== raw[raw.length - 1]) {
            if (family !== "oxy" && raw[1] === 255) raw.fill(0);
            throw new ViatomError("format");
          }
          frames.push({
            family,
            sequence: family === "oxy" ? raw[3] | raw[4] << 8 : raw[4],
            status: family === "oxy" ? raw[1] : raw[3],
            command: family === "oxy" ? void 0 : raw[1],
            payload: raw.slice(7, -1),
            raw
          });
          if (frames.length > 64) throw new ViatomError("capacity");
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

// src/integrations/viatom/ecn/codec.ts
function checked(bytes, min, max) {
  if (!(bytes instanceof Uint8Array) || bytes.length < min)
    throw new ViatomError2("format");
  if (bytes.length > max) throw new ViatomError2("capacity");
}
function state(raw) {
  return {
    state: raw[0],
    durationRaw: new DataView(
      raw.buffer,
      raw.byteOffset,
      raw.byteLength
    ).getUint16(1, true),
    durationUnit: null,
    mode: raw[3],
    reserved: raw.subarray(4),
    raw
  };
}
function decodeViatomEcnState(bytes, maxBytes = 8192) {
  checked(bytes, 4, viatomBound(maxBytes, 4, 65535));
  return state(bytes.slice());
}
function decodeViatomEcnLive(bytes, maxBytes = 8192) {
  checked(bytes, 13, viatomBound(maxBytes, 13, 65535));
  const channels = bytes[10], pointsPerChannel = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength
  ).getUint16(11, true);
  if (bytes.length !== 13 + channels * pointsPerChannel)
    throw new ViatomError2("format");
  const raw = bytes.slice(), waveRaw = raw.subarray(10), values = raw.subarray(13);
  return {
    state: state(raw.subarray(0, 10)),
    wave: {
      channels,
      pointsPerChannel,
      organization: "channel-major",
      values,
      sdkSignedValues: new Int8Array(
        values.buffer,
        values.byteOffset,
        values.length
      ),
      unit: "native-count",
      sampleRateHz: null,
      raw: waveRaw
    },
    raw
  };
}
function utf8(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes
    );
  } catch {
    throw new ViatomError2("format");
  }
}
function decodeViatomEcnDiagnosis(bytes, maxBytes = 8192) {
  checked(bytes, 2, viatomBound(maxBytes, 2, 65535));
  let json;
  try {
    json = JSON.parse(utf8(bytes));
  } catch {
    throw new ViatomError2("format");
  }
  if (!json || typeof json !== "object" || Array.isArray(json) || !Object.hasOwn(json, "DiagnosisResult"))
    throw new ViatomError2("format");
  const entries = json.DiagnosisResult;
  if (!Array.isArray(entries)) throw new ViatomError2("format");
  if (entries.length > 256) throw new ViatomError2("capacity");
  const todo = [{ value: json, depth: 0 }];
  let nodes = 0;
  while (todo.length) {
    const { value, depth } = todo.pop();
    if (++nodes > 4096 || depth > 32) throw new ViatomError2("capacity");
    if (typeof value === "number" && !Number.isFinite(value))
      throw new ViatomError2("format");
    if (value && typeof value === "object") {
      const children = Object.values(value);
      if (children.length + nodes + todo.length > 4096)
        throw new ViatomError2("capacity");
      for (const v of children) todo.push({ value: v, depth: depth + 1 });
    }
  }
  return {
    entries,
    diagnoses: entries.every((v) => typeof v === "string") ? entries : null,
    json,
    raw: bytes.slice()
  };
}
function nameBytes(name) {
  if (typeof name !== "string" || !name.trim() || name === "." || name === ".." || /[\u0000-\u001f\u007f/\\]/u.test(name))
    throw new ViatomError2("input");
  const bytes = new TextEncoder().encode(name);
  if (bytes.length > 16 || utf8(bytes) !== name) throw new ViatomError2("input");
  return bytes;
}
function encodeViatomEcnFileName(name) {
  const raw = new Uint8Array(20);
  raw.set(nameBytes(name));
  return raw;
}
function decodeViatomEcnFileList(bytes) {
  checked(bytes, 1, 4081);
  if (bytes.length !== 1 + 16 * bytes[0]) throw new ViatomError2("format");
  const files = [];
  for (let i = 0; i < bytes[0]; i++) {
    const raw = bytes.slice(1 + i * 16, 17 + i * 16), zero = raw.indexOf(0), end = zero < 0 ? 16 : zero;
    if (zero >= 0 && raw.subarray(zero).some((v) => v !== 0))
      throw new ViatomError2("format");
    const name = utf8(raw.subarray(0, end));
    try {
      nameBytes(name);
    } catch {
      throw new ViatomError2("format");
    }
    files.push({ name, raw });
  }
  return files;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/ecn/native.ts
import { ViatomError as ViatomError8, viatomGatt as viatomGatt3 } from "../viatom-types.js";

// src/integrations/viatom/request-session.ts
import {
  ViatomError as ViatomError5,
  viatomGatt as viatomGatt2
} from "../viatom-types.js";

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

// src/integrations/viatom/request-session.ts
function createViatomRequestSession(input, pushBinding) {
  const o = { ...input };
  if (![
    "er1",
    "er2",
    "er3",
    "ecn",
    "lepod",
    "bp2",
    "bp2w",
    "lpbp2w",
    "bp3"
  ].includes(o.family) || !["echo-request", "preserve"].includes(o.responseCounter ?? "echo-request"))
    throw new ViatomError5("input");
  const responseStatus = viatomBound(o.responseStatus, 0, 255);
  if (o.accessRequiredStatus !== void 0)
    viatomBound(o.accessRequiredStatus, 0, 255);
  return createViatomCommandSession({
    ...o,
    protocol: viatomGatt2.oxy,
    // Separate internal argument prevents untyped caller option spreads from enabling push in demand facades.
    onUnsolicited: pushBinding,
    rejectPartialWithoutRequest: !pushBinding,
    decoder: createViatomDecoder(o.family, o.maxPayloadBytes),
    encode: (command, sequence, body) => encodeViatomRequest(o.family, command, sequence, body),
    matches: (frame, sequence) => (o.responseCounter ?? "echo-request") === "preserve" || frame.sequence === sequence,
    validate: (frame) => {
      if (frame.status !== responseStatus)
        throw new ViatomError5(
          frame.status === o.accessRequiredStatus ? "access-required" : "device",
          frame.status
        );
    }
  });
}

// src/integrations/viatom/file-transfer.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError6
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError6("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}

// src/integrations/viatom/file-transfer.ts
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
  let state2 = "none";
  return {
    fileReadClosed: () => state2 === "none" ? null : state2 === "closed",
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
          state2 = "possibly-open";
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
          state2 = "closed";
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
              state2 = "closed";
            }
          } finally {
            clearTimeout(timer);
          }
        }
      }, signal);
    }
  };
}

// src/integrations/viatom/ecn/native.ts
var viatomEcnGatt = viatomGatt3.oxy;
function snapshotEcnOptions(input) {
  if (!input || !["ecn-sdk139-demand", "ecn-sdk139-stream"].includes(input.profile) || !["echo-request", "preserve"].includes(input.responseCounter) || [
    "family",
    "model",
    "expectedSerial",
    "expectedInfoPayload",
    "decode",
    "calibration"
  ].some((k) => Object.hasOwn(input, k)))
    throw new ViatomError8("input");
  if (input.profile === "ecn-sdk139-demand" && ["startup", "maxQueuedPackets", "maxQueuedBytes"].some(
    (k) => Object.hasOwn(input, k)
  ))
    throw new ViatomError8("input");
  if (input.profile === "ecn-sdk139-stream") {
    const start = input.startup;
    if (start !== void 0 && (!start || typeof start !== "object" || !Object.keys(start).length || Object.entries(start).some(
      ([k, v]) => !["realtime", "collection"].includes(k) || v !== true
    )))
      throw new ViatomError8("input");
    viatomBound(input.maxQueuedPackets ?? 32, 1, 4096);
    viatomBound(input.maxQueuedBytes ?? 1048576, 1, 67108864);
  }
  return {
    ...input,
    ...input.profile === "ecn-sdk139-stream" && input.startup ? { startup: { ...input.startup } } : {},
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function createEcnSession(input) {
  const o = snapshotEcnOptions(input), stream = o.profile === "ecn-sdk139-stream", maxPackets = stream ? o.maxQueuedPackets ?? 32 : 1, maxBytes = stream ? o.maxQueuedBytes ?? 1048576 : 1;
  const queue = stream ? createViatomQueue(
    maxPackets
  ) : void 0;
  let polls = 0, index = 0, pushedPackets = 0, deliveredPackets = 0, queuedBytes = 0, discardedPackets = 0, startupState, startupResponse;
  let realtime = null, collection = null;
  const controls = () => structuredClone({ realtime, collection });
  const clear = () => {
    discardedPackets += queue?.clear() ?? 0;
    queuedBytes = 0;
  };
  function reading(kind, data, frame) {
    return {
      kind,
      source: o.source,
      index: index++,
      data,
      frame,
      clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
      clockBasis: "host-receipt"
    };
  }
  async function control(exchange, command) {
    const names = {
      1: "start-rt-data",
      2: "stop-rt-data",
      4: "start-collect",
      5: "stop-collect"
    };
    const frame = await exchange(command), receipt = {
      kind: "ecn-control",
      source: o.source,
      control: names[command],
      acknowledgement: "native-status-1",
      frame,
      clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
      clockBasis: "host-receipt"
    };
    if (command <= 2) realtime = structuredClone(receipt);
    else collection = structuredClone(receipt);
    return receipt;
  }
  const onPush = (frame) => {
    if (frame.command !== 6 && frame.command !== 8) return false;
    if (frame.status !== 1) throw new ViatomError8("device", frame.status);
    const charge = frame.raw.length + 2 * frame.payload.length;
    if (queue.size >= maxPackets || charge > maxBytes - queuedBytes)
      throw new ViatomError8("capacity");
    const data = decodeViatomEcnLive(frame.payload, o.maxPayloadBytes), r = reading(
      frame.command === 6 ? "ecn-live" : "ecn-collect",
      data,
      frame
    );
    queue.push({ reading: r, charge });
    queuedBytes += charge;
    pushedPackets++;
    return true;
  };
  const session = createViatomRequestSession(
    {
      ...o,
      family: "ecn",
      responseStatus: 1,
      initialize: async (exchange) => {
        const frame = await exchange(3);
        startupState = decodeViatomEcnState(frame.payload, o.maxPayloadBytes);
        startupResponse = frame;
        if (o.profile === "ecn-sdk139-stream") {
          if (o.startup?.realtime) await control(exchange, 1);
          if (o.startup?.collection) await control(exchange, 4);
        }
      }
    },
    stream ? onPush : void 0
  );
  session.signal.addEventListener("abort", clear, { once: true });
  const transfer = createViatomFileTransfer(session, o.source, "ecn", {
    sizeReplyBytes: 4,
    encodeName: encodeViatomEcnFileName
  });
  function query(command, kind, decode) {
    return session.operation(async () => {
      const frame = await session.exchange(command), data = decode(frame.payload);
      polls++;
      return reading(kind, data, frame);
    });
  }
  const tools = {
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!startupState || !startupResponse) throw new ViatomError8("closed");
      return {
        family: "ecn",
        model: "ECN",
        sdkModelId: 110,
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        identity: "selected-link-no-native-serial",
        mode: stream ? "explicit-push-control" : "readonly-demand",
        responseCounter: o.responseCounter,
        startupState: structuredClone(startupState),
        startupResponse: structuredClone(startupResponse),
        ...stream ? { controls: controls() } : {}
      };
    },
    getState: () => query(3, "ecn-state", (b) => decodeViatomEcnState(b, o.maxPayloadBytes)),
    getDiagnosisResult: () => query(
      7,
      "ecn-diagnosis",
      (b) => decodeViatomEcnDiagnosis(b, o.maxPayloadBytes)
    ),
    listFiles: () => session.operation(async () => {
      const raw = await session.exchange(241);
      return {
        source: o.source,
        family: "ecn",
        files: decodeViatomEcnFileList(raw.payload),
        raw
      };
    }),
    readFile: transfer.readFile
  };
  let closing;
  const close = () => {
    if (closing) return closing;
    clear();
    return closing = session.close().then((r) => ({
      ...r,
      nativeAcquisitionStopped: false,
      fileReadClosed: transfer.fileReadClosed(),
      ...stream ? { controls: controls(), discardedPackets } : {}
    }));
  };
  const stats = () => ({
    ...session.stats(),
    polls,
    ...stream ? {
      pushedPackets,
      deliveredPackets,
      queuedPackets: queue.size,
      queuedBytes,
      discardedPackets
    } : {}
  });
  return {
    tools,
    close,
    stats,
    demand: () => query(6, "ecn-live", (b) => decodeViatomEcnLive(b, o.maxPayloadBytes)),
    collect: () => query(8, "ecn-collect", (b) => decodeViatomEcnLive(b, o.maxPayloadBytes)),
    pull: () => session.operation(async () => {
      const next = queue.shift();
      if (!next) return null;
      queuedBytes -= next.charge;
      deliveredPackets++;
      return next.reading;
    }),
    control: (command) => session.operation(() => control(session.exchange, command))
  };
}
function createViatomEcn(input) {
  if (input?.profile !== "ecn-sdk139-demand") throw new ViatomError8("input");
  const c = createEcnSession(input);
  return Object.freeze({
    ...c.tools,
    get closed() {
      return c.tools.closed;
    },
    read: c.demand,
    getCollectData: c.collect,
    stats: c.stats,
    close: c.close
  });
}
function createViatomEcnStream(input) {
  if (input?.profile !== "ecn-sdk139-stream") throw new ViatomError8("input");
  const c = createEcnSession(input);
  return Object.freeze({
    ...c.tools,
    get closed() {
      return c.tools.closed;
    },
    read: c.pull,
    startRtData: () => c.control(1),
    stopRtData: () => c.control(2),
    startCollect: () => c.control(4),
    stopCollect: () => c.control(5),
    stats: c.stats,
    close: c.close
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

// src/integrations/viatom/ecn/device.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";
function ecnDevice(mapping, input, connect) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["ecg", "activity", "events", "profile"].includes(k) || v !== true
  ))
    throw new ViatomError9("input");
  const stream = input.profile === "ecn-sdk139-stream", source = input.source;
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c) => {
          if (k === "profile")
            return { kind: "ecn-profile", source, profile: c.metadata() };
          if (k === "events") {
            const r2 = await c.getDiagnosisResult();
            return r2.data.entries.length ? r2 : null;
          }
          if (k === "activity" && !stream) return c.getState();
          const r = await c.read();
          return r && (k === "activity" || r.data.wave.values.length) ? r : null;
        },
        select: (r) => {
          if (k === "profile")
            return r.kind === "ecn-profile" ? r.profile : void 0;
          if (k === "events")
            return r.kind === "ecn-diagnosis" ? r.data : void 0;
          if (k === "activity")
            return r.kind === "ecn-state" ? r.data : r.kind === "ecn-live" || r.kind === "ecn-collect" ? r.data.state : void 0;
          return r.kind === "ecn-live" || r.kind === "ecn-collect" ? r.data.wave : void 0;
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:ecn",
    transport: source.transport,
    routes,
    connect: (_input, signal) => connect(signal)
  });
}
function viatomEcnDevice(mapping, input) {
  if (input?.profile !== "ecn-sdk139-demand") throw new ViatomError9("input");
  const o = snapshotEcnOptions(input);
  return ecnDevice(
    mapping,
    o,
    (signal) => createViatomEcn({ ...o, signal })
  );
}
function viatomEcnStreamDevice(mapping, input) {
  if (input?.profile !== "ecn-sdk139-stream") throw new ViatomError9("input");
  const o = snapshotEcnOptions(input);
  return ecnDevice(
    mapping,
    o,
    (signal) => createViatomEcnStream({ ...o, signal })
  );
}
export {
  createViatomEcn,
  createViatomEcnStream,
  decodeViatomEcnDiagnosis,
  decodeViatomEcnFileList,
  decodeViatomEcnLive,
  decodeViatomEcnState,
  encodeViatomEcnFileName,
  viatomEcnDevice,
  viatomEcnGatt,
  viatomEcnStreamDevice
};
