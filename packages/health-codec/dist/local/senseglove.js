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

// src/integrations/senseglove/input.ts
var SenseGloveError = class extends Error {
  constructor(code, native) {
    super("SenseGlove: " + code);
    this.code = code;
    this.native = native;
    this.name = "SenseGloveError";
  }
  code;
  native;
};
var fields = (v, keys) => hapticsFields(v, keys, () => new SenseGloveError("input"));
function integer(v, min, max) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new SenseGloveError("input");
  return v;
}
function number(v, min, max) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new SenseGloveError("input");
  return v;
}
function text(v, max = 256) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new SenseGloveError("input");
  return v;
}
function model(v) {
  if (v !== "dk1" && v !== "nova" && v !== "nova2")
    throw new SenseGloveError("input");
  return v;
}
function inputArray(v, max) {
  if (!Array.isArray(v) || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new SenseGloveError("input");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d) || !d.enumerable)
      throw new SenseGloveError("input");
    return d.value;
  });
}
function levels(v) {
  const a = inputArray(v, 5);
  if (a.length !== 5) throw new SenseGloveError("input");
  return a.map((v2) => number(v2, 0, 1));
}
function waveform(v) {
  const r = fields(v, [
    "amplitude",
    "waveType",
    "attack",
    "sustain",
    "decay",
    "frequencyStart",
    "frequencyEnd",
    "frequencySwitchTime",
    "frequencySwitchFactor",
    "repeatAmount"
  ]);
  const time = (v2) => {
    const x = number(v2, 0, 1);
    if (x !== 0 && x < 0.01) throw new SenseGloveError("input");
    return x;
  };
  const out = {
    amplitude: number(r.amplitude, 0, 1),
    waveType: integer(r.waveType, 1, 6),
    attack: time(r.attack),
    sustain: number(r.sustain, 0.01, 1),
    decay: time(r.decay),
    frequencyStart: number(r.frequencyStart, 10, 500),
    frequencyEnd: number(r.frequencyEnd, 10, 500),
    frequencySwitchTime: number(r.frequencySwitchTime, 0, 1),
    frequencySwitchFactor: number(r.frequencySwitchFactor, 1, 3),
    repeatAmount: integer(r.repeatAmount, 1, 1e4)
  };
  if (Math.max(out.frequencyStart, out.frequencyEnd) * out.frequencySwitchFactor > 500)
    throw new SenseGloveError("input");
  return Object.freeze(out);
}
function readSenseGloveOutput(v, m, maxHold) {
  const r = fields(v, [
    "holdMs",
    "forceLevels",
    "vibrationLevels",
    "squeezeLevel",
    "waveforms"
  ]), holdMs = integer(r.holdMs, 1, maxHold);
  const forceLevels = r.forceLevels === void 0 ? void 0 : levels(r.forceLevels), vibrationLevels = r.vibrationLevels === void 0 ? void 0 : levels(r.vibrationLevels);
  if (r.squeezeLevel !== void 0 && m !== "nova2")
    throw new SenseGloveError("unsupported");
  const squeezeLevel = r.squeezeLevel === void 0 ? void 0 : number(r.squeezeLevel, 0, 1);
  const waveforms = r.waveforms === void 0 ? [] : inputArray(r.waveforms, 8).map((v2) => {
    const a = fields(v2, ["location", "waveform"]), w = waveform(a.waveform);
    if ((w.attack + w.sustain + w.decay) * w.repeatAmount * 1e3 > holdMs + 1e-6)
      throw new SenseGloveError("input");
    return Object.freeze({
      location: integer(a.location, 1, 8),
      waveform: w
    });
  });
  if (new Set(waveforms.map((w) => w.location)).size !== waveforms.length || !forceLevels && !vibrationLevels && squeezeLevel === void 0 && !waveforms.length)
    throw new SenseGloveError("input");
  return Object.freeze({
    holdMs,
    ...forceLevels ? { forceLevels: Object.freeze(forceLevels) } : {},
    ...vibrationLevels ? { vibrationLevels: Object.freeze(vibrationLevels) } : {},
    ...squeezeLevel !== void 0 ? { squeezeLevel } : {},
    ...waveforms.length ? { waveforms: Object.freeze(waveforms) } : {}
  });
}
function snapshot(value) {
  let count = 0, dataUnits = 0;
  const copy = (v, depth) => {
    if (++count > 1e5 || depth > 16) throw new SenseGloveError("protocol");
    if (v === null || typeof v === "boolean" || typeof v === "number") return v;
    if (typeof v === "string") {
      dataUnits += v.length;
      if (v.length > 1048576 || dataUnits > 4194304)
        throw new SenseGloveError("protocol");
      return v;
    }
    if (v instanceof Uint8Array) {
      dataUnits += v.byteLength;
      if (v.byteLength > 1048576 || dataUnits > 4194304)
        throw new SenseGloveError("protocol");
      return new Uint8Array(v);
    }
    if (Array.isArray(v)) {
      if (v.length > 4096 || Reflect.ownKeys(v).length !== v.length + 1)
        throw new SenseGloveError("protocol");
      const out = [];
      for (let i = 0; i < v.length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !("value" in d) || !d.enumerable)
          throw new SenseGloveError("protocol");
        out.push(copy(d.value, depth + 1));
      }
      return Object.freeze(out);
    }
    if (v && typeof v === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(v))) {
      const out = /* @__PURE__ */ Object.create(null);
      for (const k of Reflect.ownKeys(v)) {
        if (typeof k !== "string" || ["__proto__", "prototype", "constructor"].includes(k))
          throw new SenseGloveError("protocol");
        const d = Object.getOwnPropertyDescriptor(v, k);
        if (!d.enumerable || !("value" in d))
          throw new SenseGloveError("protocol");
        out[k] = copy(d.value, depth + 1);
      }
      return Object.freeze(out);
    }
    throw new SenseGloveError("protocol");
  };
  return copy(value, 0);
}
var protocol = () => {
  throw new SenseGloveError("protocol");
};
function record(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return protocol();
  return v;
}
var bool = (v) => typeof v === "boolean" || protocol();
var str = (v) => typeof v === "string" || protocol();
var num = (v) => typeof v === "number" || protocol();
function list(v, fn) {
  if (!Array.isArray(v) || v.length > 4096) return protocol();
  for (const x of v) fn(x);
}
function vec(v, q = false) {
  const r = record(v);
  for (const k of q ? ["x", "y", "z", "w"] : ["x", "y", "z"]) num(r[k]);
}
function result(v, fn) {
  const r = record(v);
  bool(r.ok);
  if (r.ok === false) {
    if (r.value !== null) protocol();
  } else fn(r.value);
}
function checkProfile(v) {
  const r = record(v);
  if (!["dk1", "nova", "nova2"].includes(r.model)) protocol();
  for (const k of [
    "deviceId",
    "hardwareVersion",
    "firmwareString",
    "address",
    "sdkVersion",
    "backendVersion",
    "sgConnectVersion",
    "gloveInfoSerialized",
    "handGeometrySerialized"
  ])
    str(r[k]);
  if (r.ipcAddress !== null) protocol();
  for (const k of [
    "deviceType",
    "firmwareVersion",
    "subFirmwareVersion",
    "deviceIndex",
    "connectionType",
    "backendType"
  ])
    if (typeof r[k] !== "number" || !Number.isSafeInteger(r[k])) protocol();
  for (const k of ["isRight", "wireless", "hasBattery"]) bool(r[k]);
  if (r.deviceType !== { dk1: 0, nova: 2, nova2: 3 }[r.model])
    protocol();
  const seen = /* @__PURE__ */ new Set();
  list(r.waveformSupport, (v2) => {
    const x = record(v2);
    if (typeof x.location !== "number" || !Number.isInteger(x.location) || x.location < 1 || x.location > 8 || seen.has(x.location))
      protocol();
    seen.add(x.location);
    bool(x.supported);
  });
  if (seen.size !== 8) protocol();
}
function readSenseGloveProfile(v) {
  const r = snapshot(v);
  checkProfile(r);
  return r;
}
function readSenseGloveOpened(v) {
  const r = record(snapshot(v));
  str(r.session);
  if (!r.session || r.nativeWatchdog !== true) protocol();
  checkProfile(r.profile);
  for (const k of ["maxHoldMs", "idleTimeoutMs"])
    if (typeof r[k] !== "number" || !Number.isInteger(r[k]) || r[k] < 1 || r[k] > 6e4)
      protocol();
  return r;
}
function readSenseGloveFrame(v) {
  const r = record(snapshot(v));
  if (!["dk1", "nova", "nova2"].includes(r.model)) protocol();
  str(r.deviceId);
  bool(r.connected);
  if (typeof r.hostTimeMs !== "number" || !Number.isFinite(r.hostTimeMs) || r.hostTimeMs < 0)
    protocol();
  for (const k of [
    "packetsReceivedPerSecond",
    "packetsSentPerSecond",
    "calibrationState"
  ])
    num(r[k]);
  bool(r.charging);
  str(r.calibrationInstruction);
  if (r.lastStop !== null) readSenseGloveStop(r.lastStop);
  if (![null, "hold-expired", "explicit"].includes(
    r.lastStopReason
  ))
    protocol();
  result(r.imu, (v2) => vec(v2, true));
  result(r.battery, num);
  result(r.normalizedInput, (v2) => list(v2, num));
  result(r.glovePose, (v2) => {
    if (r.model !== "dk1") protocol();
    const p = record(v2);
    bool(p.isRight);
    str(p.serialized);
    for (const k of ["jointPositions", "gloveAngles"])
      list(p[k], (row) => list(row, (v3) => vec(v3)));
    list(p.jointRotations, (row) => list(row, (v3) => vec(v3, true)));
    for (const k of ["thimblePositions", "totalGloveAngles"])
      list(p[k], (v3) => vec(v3));
    list(p.thimbleRotations, (v3) => vec(v3, true));
  });
  result(r.rawSensor, (v2) => {
    if (!(v2 instanceof Uint8Array)) protocol();
  });
  result(r.pose, (v2) => {
    const p = record(v2);
    bool(p.isRight);
    str(p.serialized);
    list(p.jointPositions, (row) => list(row, (v3) => vec(v3)));
    list(p.jointRotations, (row) => list(row, (v3) => vec(v3, true)));
    list(p.handAngles, (row) => list(row, (v3) => vec(v3)));
    list(p.normalizedFlexion, num);
  });
  result(r.sensors, (v2) => {
    const s = record(v2);
    if (s.model !== r.model) protocol();
    num(s.parsedValues);
    bool(s.imuParsed);
    vec(s.imuRotation, true);
    str(s.text);
    if (s.model === "dk1") {
      list(s.sensorAngles, (row) => list(row, num));
      list(s.angleSequence, num);
      str(s.serialized);
    } else {
      num(s.sensorState);
      num(s.batteryLevel);
      bool(s.charging);
      if (s.model === "nova") {
        list(s.sensorValues, (v3) => vec(v3));
        str(s.serialized);
      } else list(s.sensorValues, (row) => list(row, (v3) => vec(v3)));
    }
  });
  return r;
}
function readSenseGloveStop(v) {
  const r = record(snapshot(v));
  for (const k of [
    "stopCalled",
    "sendResult",
    "connectedBefore",
    "connectedAfter"
  ])
    bool(r[k]);
  const yes = r.stopCalled && r.sendResult && r.connectedBefore && r.connectedAfter;
  if (r.outcome !== (yes ? "sdk-stop-dispatched" : "unconfirmed")) protocol();
  return r;
}
function readSenseGloveClose(v) {
  const r = record(snapshot(v));
  bool(r.released);
  bool(r.possibleOutput);
  if (r.stop !== null) readSenseGloveStop(r.stop);
  if (r.released && (r.possibleOutput || r.stop !== null && record(r.stop).outcome !== "sdk-stop-dispatched"))
    protocol();
  return r;
}
function readSenseGloveReceipt(v) {
  const r = record(snapshot(v));
  bool(r.accepted);
  readSenseGloveStop(r.replaced);
  for (const k of [
    "forceQueued",
    "vibrationQueued",
    "squeezeQueued",
    "sendResult"
  ])
    if (r[k] !== null) bool(r[k]);
  list(r.waveforms, (v2) => {
    const w = record(v2);
    num(w.location);
    bool(w.sent);
    const e = record(w.effective);
    for (const k of [
      "amplitude",
      "waveType",
      "attack",
      "sustain",
      "decay",
      "frequencyStart",
      "frequencyEnd",
      "frequencySwitchTime",
      "frequencySwitchFactor",
      "repeatAmount",
      "effectTime",
      "totalEffectTime"
    ])
      num(e[k]);
    bool(e.infinite);
    bool(e.frequencyJumps);
  });
  if (r.rollback !== null) readSenseGloveStop(r.rollback);
  if (r.physicalOutput !== "unknown") protocol();
  if (r.accepted && (record(r.replaced).outcome !== "sdk-stop-dispatched" || r.rollback !== null || [r.forceQueued, r.vibrationQueued, r.squeezeQueued, r.sendResult].some(
    (v2) => v2 === false
  ) || r.waveforms.some((w) => !w.sent)))
    protocol();
  return r;
}

// src/integrations/senseglove/host.ts
var cache = /* @__PURE__ */ new WeakMap();
function createSenseGloveHost(rpc) {
  if (!rpc || typeof rpc.request !== "function")
    throw new SenseGloveError("input");
  const old = cache.get(rpc);
  if (old) return old;
  const host = Object.freeze({
    rpc,
    signal: rpc.signal,
    devices: () => rpc.request("devices", {}),
    open: (input) => rpc.request("open", input),
    read: (session) => rpc.request("read", { session }),
    output: (session, output, expiresAtMs) => rpc.request("output", { session, output, expiresAtMs }),
    stop: (session) => rpc.request("stop", { session }),
    close: (session) => rpc.request("close", { session }),
    calibration: (session, action, expiresAtMs) => rpc.request("calibration", { session, action, expiresAtMs }),
    sensorMode: (session, mode, expiresAtMs) => rpc.request("sensorMode", { session, mode, expiresAtMs })
  });
  cache.set(rpc, host);
  return host;
}

// src/integrations/senseglove/client.ts
import { ownCueSession } from "./haptics-cue-session.js";
var scopes = /* @__PURE__ */ new WeakMap();
function scope(host, id) {
  let map = scopes.get(host);
  if (!map) {
    map = /* @__PURE__ */ new Map();
    scopes.set(host, map);
  }
  let value = map.get(id);
  if (!value) {
    if (map.size >= 128) throw new SenseGloveError("busy");
    value = {};
    map.set(id, value);
  }
  const target = value;
  return {
    target,
    released() {
      if (map.get(id) === target) map.delete(id);
    }
  };
}
async function connectSenseGlove(options, selection, signal) {
  const o = fields(options, [
    "host",
    "model",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "maxPendingRequests",
    "maxHoldMs",
    "idleTimeoutMs",
    "clock"
  ]), s = fields(selection, ["deviceId", "hand"]), selected = model(o.model), id = text(s.deviceId);
  if (s.hand !== "left" && s.hand !== "right")
    throw new SenseGloveError("input");
  const host = options.host;
  if (!host || typeof host !== "object") throw new SenseGloveError("input");
  for (const k of [
    "devices",
    "open",
    "read",
    "output",
    "stop",
    "close",
    "calibration",
    "sensorMode"
  ])
    if (typeof host[k] !== "function") throw new SenseGloveError("input");
  const requestMs = integer(o.requestTimeoutMs ?? 5e3, 1, 6e4), closeMs = integer(o.closeTimeoutMs ?? 2e3, 1, 6e4), maxHold = integer(o.maxHoldMs ?? 5e3, 1, 6e4), idle = integer(o.idleTimeoutMs ?? 15e3, 1, 6e4), clock = o.clock ?? Date.now;
  if (typeof clock !== "function") throw new SenseGloveError("input");
  const expiry = () => integer(clock(), 0, Number.MAX_SAFE_INTEGER - requestMs) + requestMs;
  const signals = [o.signal, signal, host.signal].filter(
    (v) => v !== void 0
  );
  for (const v of signals)
    assertHapticsSignal(v, () => new SenseGloveError("input"));
  let opened, lastNativeClose;
  const openExpires = expiry();
  if (signals.some((s2) => s2.aborted)) throw new SenseGloveError("aborted");
  const selectedScope = scope(host, id);
  const owner = await ownCueSession({
    target: selectedScope.target,
    released: selectedScope.released,
    requestMs,
    closeMs,
    maxPending: integer(o.maxPendingRequests ?? 4, 1, 16),
    signals,
    error: (code, raw) => raw instanceof SenseGloveError ? raw : new SenseGloveError(code, raw),
    open: () => host.open({
      deviceId: id,
      hand: s.hand,
      model: selected,
      maxHoldMs: maxHold,
      idleTimeoutMs: idle,
      expiresAtMs: openExpires
    }),
    validOpen: (v) => {
      const r = readSenseGloveOpened(v);
      if (r.profile.deviceId !== id || r.profile.model !== selected || r.profile.isRight !== (s.hand === "right") || r.maxHoldMs > maxHold || r.idleTimeoutMs > idle)
        return false;
      opened = r;
      return true;
    },
    close: async (token) => lastNativeClose = readSenseGloveClose(await host.close(token)),
    validClose: (r) => r.released && !r.possibleOutput
  });
  function run(fn, s2) {
    const p = owner.run(fn, s2);
    void p.catch((e) => {
      if (!(e instanceof SenseGloveError) || !["input", "busy", "unsupported"].includes(e.code))
        void owner.close();
    });
    return p;
  }
  return Object.freeze({
    api: Object.freeze({
      host,
      opened,
      get lastNativeCloseResult() {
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
    /** SDK latest-value reads are not an atomic sensor acquisition or a world-space tracking estimate. */
    read(s2) {
      return run(async (token) => {
        const f = readSenseGloveFrame(await host.read(token));
        if (f.deviceId !== id || f.model !== selected || f.pose.ok && f.pose.value.isRight !== opened.profile.isRight)
          throw new SenseGloveError("protocol");
        return f;
      }, s2);
    },
    /** Complete replacement output on the leased glove, with an independently enforced native hold limit. */
    async output(request, s2) {
      const value = readSenseGloveOutput(request, selected, opened.maxHoldMs);
      for (const w of value.waveforms ?? [])
        if (!opened.profile.waveformSupport.some(
          (c) => c.location === w.location && c.supported
        ))
          throw new SenseGloveError("unsupported");
      return run(async (token) => {
        const r = readSenseGloveReceipt(
          await host.output(token, value, expiry())
        );
        const sent = value.waveforms ?? [];
        if (r.waveforms.length > sent.length || r.accepted && r.waveforms.length !== sent.length || r.waveforms.some((w, i) => w.location !== sent[i].location))
          throw new SenseGloveError("protocol");
        return r;
      }, s2);
    },
    stop(s2) {
      const p = run(
        async (token) => readSenseGloveStop(await host.stop(token)),
        s2
      );
      void p.then(
        (r) => {
          if (r.outcome === "unconfirmed") void owner.close();
        },
        () => {
        }
      );
      return p;
    },
    devices(s2) {
      return run(async () => {
        const r = snapshot(await host.devices());
        if (!Array.isArray(r) || r.length > 128)
          throw new SenseGloveError("protocol");
        return Object.freeze(
          r.map((v) => readSenseGloveProfile(v))
        );
      }, s2);
    },
    async calibration(action, s2) {
      if (!["reset", "end", "load-profile"].includes(action))
        throw new SenseGloveError("input");
      return run(async (token) => {
        const r = snapshot(await host.calibration(token, action, expiry()));
        if (r.completed !== true) throw new SenseGloveError("protocol");
        return r;
      }, s2);
    },
    async sensorMode(mode, s2) {
      if (!["raw", "normalized"].includes(mode))
        throw new SenseGloveError("input");
      if (selected !== "nova2") throw new SenseGloveError("unsupported");
      return run(async (token) => {
        const r = snapshot(await host.sensorMode(token, mode, expiry()));
        if (typeof r.sent !== "boolean") throw new SenseGloveError("protocol");
        return r;
      }, s2);
    }
  });
}

// src/integrations/senseglove/device.ts
import { healthReady, healthReading } from "../api/index.js";
function senseGloveDevice(options) {
  let active, starting = false, lastClose;
  return Object.freeze({
    id: "senseglove",
    transport: "sgcore-native",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new SenseGloveError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      if (starting || active && !active.closed)
        throw new SenseGloveError("busy");
      starting = true;
      try {
        active = await connectSenseGlove(options, r, c.signal);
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
      fields(r ?? {}, []);
      if (c.signal.aborted) throw new SenseGloveError("aborted");
      return healthReading(c.session.api.opened.profile, c.session.api.opened);
    },
    async getDevices(r, c) {
      fields(r ?? {}, []);
      const v = await c.session.devices(c.signal);
      return healthReading(v, v);
    },
    /** Hand activity here means native hand kinematics/sensors, not an inferred activity label. */
    async getActivity(r, c) {
      fields(r ?? {}, []);
      const f = await c.session.read(c.signal);
      return healthReading(f, f);
    },
    streams: Object.freeze({
      /** Explicit latest-value cadence; no prefetch or timer while a frame is yielded. */
      async *activity(r, c) {
        const request = fields(r, ["intervalMs"]), interval = integer(request.intervalMs, 1, 6e4);
        for (; ; ) {
          if (c.signal.aborted) throw new SenseGloveError("aborted");
          const f = await c.session.read(c.signal);
          yield healthReading(f, f);
          await new Promise((resolve, reject) => {
            const abort = () => {
              clearTimeout(timer);
              c.signal.removeEventListener("abort", abort);
              reject(new SenseGloveError("aborted"));
            };
            const timer = setTimeout(() => {
              c.signal.removeEventListener("abort", abort);
              resolve();
            }, interval);
            c.signal.addEventListener("abort", abort, { once: true });
            if (c.signal.aborted) abort();
          });
        }
      }
    }),
    commands: Object.freeze({
      output: (r, c) => c.session.output(r, c.signal),
      stop: (r, c) => {
        fields(r ?? {}, []);
        return c.session.stop(c.signal);
      },
      calibration: (r, c) => {
        const v = fields(r, ["action"]);
        return c.session.calibration(v.action, c.signal);
      },
      sensorMode: (r, c) => {
        const v = fields(r, ["mode"]);
        return c.session.sensorMode(v.mode, c.signal);
      }
    })
  });
}
export {
  SenseGloveError,
  connectSenseGlove,
  createSenseGloveHost,
  readSenseGloveFrame,
  readSenseGloveOutput,
  readSenseGloveProfile,
  senseGloveDevice
};
