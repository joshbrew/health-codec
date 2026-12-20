// src/local/haptics-request.ts
function assertHapticsSignal(value, error) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error();
}
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/meta-haptics/openxr-client.ts
import { ownCueSession } from "./haptics-cue-session.js";
var OpenXrPcmError = class extends Error {
  constructor(code, raw) {
    super("OpenXR PCM: " + code);
    this.code = code;
    this.raw = raw;
    this.name = "OpenXrPcmError";
  }
  code;
  raw;
};
var xrFields = (v, keys) => hapticsFields(v, keys, () => new OpenXrPcmError("input"));
var integer = (v, min, max) => typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
var result = (v) => integer(v, -2147483648, 2147483647);
var token = (v) => typeof v === "string" && v.length > 0 && v.length <= 256;
var typedArrayPrototype = Object.getPrototypeOf(Float32Array.prototype);
var nativeLength = Object.getOwnPropertyDescriptor(
  typedArrayPrototype,
  "length"
).get;
var nativeBuffer = Object.getOwnPropertyDescriptor(
  typedArrayPrototype,
  "buffer"
).get;
function captureOpenXrPcmBlock(v) {
  const b = xrFields(v, ["samples", "sampleRate", "append"]);
  const length = b.samples instanceof Float32Array ? nativeLength.call(b.samples) : 0;
  if (!(b.samples instanceof Float32Array) || length < 1 || length > 4e3 || typeof b.sampleRate !== "number" || !Number.isFinite(b.sampleRate) || Math.fround(b.sampleRate) <= 0 || b.sampleRate > 34028234663852886e22 || typeof b.append !== "boolean")
    throw new OpenXrPcmError("input");
  if (typeof SharedArrayBuffer !== "undefined" && nativeBuffer.call(b.samples) instanceof SharedArrayBuffer)
    throw new OpenXrPcmError("input");
  const samples = new Float32Array(length);
  samples.set(b.samples);
  for (const v2 of samples)
    if (!Number.isFinite(v2) || v2 < -1 || v2 > 1)
      throw new OpenXrPcmError("input");
  return Object.freeze({
    samples,
    sampleRate: Math.fround(b.sampleRate),
    append: b.append
  });
}
async function connectOpenXrPcm(input, signal) {
  const o = xrFields(input, [
    "host",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "clock"
  ]), host = o.host;
  if (!host || !["open", "getDeviceSampleRate", "submit", "stop", "close"].every(
    (k) => typeof host[k] === "function"
  ) || o.clock !== void 0 && typeof o.clock !== "function")
    throw new OpenXrPcmError("input");
  const budget = (v, d) => {
    const n = v ?? d;
    if (!integer(n, 1, 6e4)) throw new OpenXrPcmError("input");
    return n;
  }, ms = budget(o.requestTimeoutMs, 5e3), clock = o.clock ?? Date.now;
  const signals = [o.signal, signal, host.signal].filter(
    (v) => v !== void 0
  );
  for (const s of signals)
    assertHapticsSignal(s, () => new OpenXrPcmError("input"));
  let opened, lastNativeClose;
  const owner = await ownCueSession({
    target: host,
    open: () => host.open(),
    close: async (s) => lastNativeClose = await host.close(s),
    requestMs: ms,
    closeMs: budget(o.closeTimeoutMs, 2e3),
    signals,
    error: (code, raw) => raw instanceof OpenXrPcmError ? raw : new OpenXrPcmError(code, raw),
    validOpen: (raw) => {
      try {
        const v = xrFields(raw, [
          "session",
          "extensionEnabled",
          "binding",
          "state"
        ]);
        if (!token(v.session) || v.extensionEnabled !== true || !token(v.binding) || !integer(v.state, 0, 2147483647))
          return false;
        opened = Object.freeze({ ...v });
        return true;
      } catch {
        return false;
      }
    },
    validClose: (v) => {
      try {
        const r = xrFields(v, ["released", "possibleOutput", "stopResult"]);
        return r.released === true && r.possibleOutput === false && (r.stopResult === null || r.stopResult === 0);
      } catch {
        return false;
      }
    }
  });
  const run = async (call, validate, signal2) => {
    try {
      return await owner.run(async (s) => {
        const v = await call(s);
        if (!validate(v)) throw new OpenXrPcmError("protocol", v);
        return v;
      }, signal2);
    } catch (e) {
      if (e instanceof OpenXrPcmError && (e.code === "protocol" || e.code === "native"))
        void owner.close();
      throw e;
    }
  };
  return Object.freeze({
    api: Object.freeze({
      host,
      opened,
      get lastNativeClose() {
        return lastNativeClose;
      }
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    close: owner.close,
    getDeviceSampleRate: (signal2) => run(
      (s) => host.getDeviceSampleRate(s),
      (v) => !!v && result(v.xrResult) && typeof v.sampleRate === "number" && Number.isFinite(v.sampleRate) && v.sampleRate >= 0 && v.sampleRate <= 34028234663852886e22,
      signal2
    ),
    submit: (input2, signal2) => {
      const block = captureOpenXrPcmBlock(input2);
      return run(
        (s) => {
          const now = clock();
          if (!integer(now, 0, Number.MAX_SAFE_INTEGER - ms))
            throw new OpenXrPcmError("input");
          return host.submit(s, block, now + ms);
        },
        (v) => !!v && result(v.xrResult) && integer(v.samplesConsumed, 0, block.samples.length),
        signal2
      );
    },
    stop: (signal2) => run(
      (s) => host.stop(s),
      (v) => !!v && result(v.xrResult),
      signal2
    )
  });
}

// src/integrations/meta-haptics/openxr-device.ts
import { healthReady, healthReading } from "../api/index.js";
function openXrPcmDevice(options) {
  let active, starting = false, lastClose;
  return Object.freeze({
    id: "openxr-pcm",
    transport: "openxr-native",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new OpenXrPcmError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      xrFields(r, []);
      if (starting || active && !active.closed)
        throw new OpenXrPcmError("busy");
      starting = true;
      try {
        active = await connectOpenXrPcm(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c) {
      lastClose = await c.session.close();
      if (active === c.session) active = void 0;
    },
    async getProfile(r, c) {
      xrFields(r ?? {}, []);
      if (c.signal.aborted) throw new OpenXrPcmError("aborted");
      return healthReading(
        {
          protocol: "XR_FB_haptic_pcm",
          binding: c.session.api.opened.binding,
          state: c.session.api.opened.state
        },
        c.session.api.opened
      );
    },
    commands: Object.freeze({
      play: (r, c) => c.session.submit(r, c.signal),
      getDeviceSampleRate: (r, c) => {
        xrFields(r ?? {}, []);
        return c.session.getDeviceSampleRate(c.signal);
      },
      stop: (r, c) => {
        xrFields(r ?? {}, []);
        return c.session.stop(c.signal);
      }
    })
  });
}

// src/integrations/meta-haptics/openxr-host.ts
var hosts = /* @__PURE__ */ new WeakMap();
function createOpenXrPcmHost(rpc) {
  if (!rpc || typeof rpc.request !== "function")
    throw new OpenXrPcmError("input");
  const old = hosts.get(rpc);
  if (old) return old;
  const host = Object.freeze({
    rpc,
    signal: rpc.signal,
    open: () => rpc.request("open", {}),
    getDeviceSampleRate: (session) => rpc.request("getDeviceSampleRate", { session }),
    submit: (session, block, expiresAtMs) => rpc.request("submit", { session, block, expiresAtMs }),
    stop: (session) => rpc.request("stop", { session }),
    close: (session) => rpc.request("close", { session })
  });
  hosts.set(rpc, host);
  return host;
}

// src/integrations/meta-haptics/openxr-pump.ts
async function createOpenXrPcmPump(connection, renderer, options) {
  const o = xrFields(options, ["bufferSamples", "rangePolicy"]), size = o.bufferSamples ?? 256;
  if (!Number.isSafeInteger(size) || typeof size !== "number" || size < 1 || size > 4e3 || o.rangePolicy !== "reject" && o.rangePolicy !== "clip" || renderer.mode !== "pcm" || renderer.positionSamples !== 0 || renderer.closed)
    throw new OpenXrPcmError("input");
  const rate = await connection.getDeviceSampleRate();
  if (rate.xrResult !== 0 || rate.sampleRate <= 0 || rate.sampleRate !== renderer.sampleRate)
    throw new OpenXrPcmError("unsupported", rate);
  const buffer = new Float32Array(size);
  let begin = 0, end = 0, append = false, busy = false, closed = false, faulted = false;
  return Object.freeze({
    get done() {
      return renderer.done && begin === end;
    },
    get pendingSamples() {
      return end - begin;
    },
    /** Local terminal close. Explicitly stop/close the connection to cancel already accepted output. */
    close() {
      closed = true;
    },
    async tick(signal) {
      if (closed || faulted) throw new OpenXrPcmError("closed");
      if (busy) throw new OpenXrPcmError("busy");
      busy = true;
      try {
        if (begin === end) {
          if (renderer.done) return null;
          begin = 0;
          end = renderer.renderInto(buffer);
          for (let i = 0; i < end; i++) {
            if (buffer[i] < -1 || buffer[i] > 1) {
              if (o.rangePolicy === "reject") {
                faulted = true;
                throw new OpenXrPcmError("input");
              }
              buffer[i] = Math.max(-1, Math.min(1, buffer[i]));
            }
          }
        }
        const raw = await connection.submit(
          {
            samples: buffer.subarray(begin, end),
            sampleRate: renderer.sampleRate,
            append
          },
          signal
        );
        if (raw.xrResult !== 0) {
          faulted = true;
          return raw;
        }
        begin += raw.samplesConsumed;
        append = true;
        return raw;
      } catch (e) {
        faulted = true;
        throw e;
      } finally {
        busy = false;
      }
    }
  });
}
export {
  OpenXrPcmError,
  connectOpenXrPcm,
  createOpenXrPcmHost,
  createOpenXrPcmPump,
  openXrPcmDevice
};
