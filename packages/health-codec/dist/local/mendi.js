// src/integrations/mendi/types.ts
var MendiError = class extends Error {
  constructor(code) {
    super(`Mendi ${code} error`);
    this.code = code;
    this.name = "MendiError";
  }
  code;
};

// src/integrations/mendi/codec.ts
var schemas = {
  frame: [
    ["acc_x", "int32"],
    ["acc_y", "int32"],
    ["acc_z", "int32"],
    ["ang_x", "int32"],
    ["ang_y", "int32"],
    ["ang_z", "int32"],
    ["temp", "float"],
    ["ir_l", "int32"],
    ["red_l", "int32"],
    ["amb_l", "int32"],
    ["ir_r", "int32"],
    ["red_r", "int32"],
    ["amb_r", "int32"],
    ["ir_p", "int32"],
    ["red_p", "int32"],
    ["amb_p", "int32"]
  ],
  sensor: [
    ["read", "bool"],
    ["address", "uint32"],
    ["data", "fixed32"]
  ],
  imu: [
    ["read", "uint32"],
    ["address", "uint32"],
    ["data", "bytes"]
  ],
  adc: [
    ["voltage", "uint32"],
    ["charging", "bool"],
    ["usb", "bool"]
  ],
  diagnostics: [
    ["adc", "adc"],
    ["imu_ok", "bool"],
    ["sensor_ok", "bool"]
  ],
  calibration: [
    ["offset_l", "float"],
    ["offset_r", "float"],
    ["offset_p", "float"],
    ["enable", "bool"],
    ["low_power_mode", "bool"]
  ]
};
var wire = {
  int32: 0,
  uint32: 0,
  bool: 0,
  float: 5,
  fixed32: 5,
  bytes: 2,
  adc: 2
};
function bound(value, max) {
  if (!Number.isSafeInteger(value) || value < 1 || value > max)
    throw new MendiError("input");
  return value;
}
var Cursor = class {
  constructor(raw) {
    this.raw = raw;
    this.view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  }
  raw;
  at = 0;
  low = 0;
  wide = false;
  view;
  take(size) {
    if (size > this.raw.length - this.at) throw new MendiError("format");
    const start = this.at;
    this.at += size;
    return start;
  }
  varint() {
    let low = 0, wide = false;
    for (let i = 0; i < 10; i++) {
      const b = this.raw[this.take(1)], bits = b & 127;
      if (i === 9 && bits > 1) throw new MendiError("format");
      if (i < 4) low |= bits << i * 7;
      else if (i === 4) {
        low |= (bits & 15) << 28;
        wide ||= bits > 15;
      } else wide ||= bits !== 0;
      if (!(b & 128)) {
        this.low = low >>> 0;
        this.wide = wide;
        return;
      }
    }
    throw new MendiError("format");
  }
  uint32() {
    this.varint();
    if (this.wide) throw new MendiError("format");
    return this.low;
  }
};
function parse(kind, raw, budget) {
  const schema = schemas[kind], cursor = new Cursor(raw), fields = [], present = /* @__PURE__ */ new Set(), nested = [];
  const value = {};
  for (const [name, type] of schema)
    value[name] = type === "bool" ? false : type === "bytes" ? new Uint8Array() : type === "adc" ? void 0 : 0;
  while (cursor.at < raw.length) {
    if (--budget.remaining < 0) throw new MendiError("capacity");
    const start = cursor.at, tag = cursor.uint32(), number = tag >>> 3, wt = tag & 7;
    if (!number || ![0, 1, 2, 5].includes(wt)) throw new MendiError("format");
    const spec = schema[number - 1];
    if (spec && wire[spec[1]] !== wt) throw new MendiError("format");
    let payloadStart = cursor.at, payloadEnd = cursor.at, decoded;
    if (wt === 0) {
      cursor.varint();
      decoded = spec?.[1] === "bool" ? cursor.low !== 0 || cursor.wide : spec?.[1] === "int32" ? cursor.low | 0 : cursor.low;
      if (spec?.[1] === "uint32" && cursor.wide) throw new MendiError("format");
    } else if (wt === 1) cursor.take(8);
    else if (wt === 5) {
      const at = cursor.take(4);
      decoded = spec?.[1] === "float" ? cursor.view.getFloat32(at, true) : cursor.view.getUint32(at, true);
    } else {
      const length = cursor.uint32();
      payloadStart = cursor.take(length);
      payloadEnd = cursor.at;
    }
    if (spec) {
      const [name, type] = spec;
      present.add(name);
      if (type === "bytes") decoded = raw.subarray(payloadStart, payloadEnd);
      if (type === "adc") {
        const packet = parse(
          "adc",
          raw.subarray(payloadStart, payloadEnd),
          budget
        );
        nested.push(packet);
        const merged = {
          ...value[name] ?? {
            voltage: 0,
            charging: false,
            usb: false
          }
        };
        for (const key of packet.present) merged[key] = packet.value[key];
        decoded = Object.freeze(merged);
      }
      value[name] = decoded;
    }
    fields.push(
      Object.freeze({
        number,
        wireType: wt,
        start,
        end: cursor.at,
        ...spec ? { name: spec[0] } : {}
      })
    );
  }
  return Object.freeze({
    schema: "mendi-v4",
    kind,
    value: Object.freeze(value),
    present: Object.freeze([...present]),
    fields: Object.freeze(fields),
    raw,
    nested: Object.freeze(nested)
  });
}
function decodeMendiMessage(kind, bytes, options = {}) {
  if (typeof kind !== "string" || !Object.hasOwn(schemas, kind) || !(bytes instanceof Uint8Array) || !options || typeof options !== "object")
    throw new MendiError("input");
  const maxBytes = bound(options.maxBytes ?? 512, 65536), maxFields = bound(options.maxFields ?? 128, 4096);
  if (bytes.byteLength > maxBytes) throw new MendiError("capacity");
  if (kind === "frame" && !bytes.length) throw new MendiError("format");
  return parse(kind, new Uint8Array(bytes), { remaining: maxFields });
}

// src/integrations/mendi/protocol.ts
var mendiProtocol = Object.freeze({
  schema: "mendi-v4",
  service: "fc3eabb0-c6c4-49e6-922a-6e551c455af5",
  characteristics: Object.freeze({
    frame: "fc3eabb1-c6c4-49e6-922a-6e551c455af5",
    sensor: "fc3eabb2-c6c4-49e6-922a-6e551c455af5",
    imu: "fc3eabb3-c6c4-49e6-922a-6e551c455af5",
    adc: "fc3eabb4-c6c4-49e6-922a-6e551c455af5",
    diagnostics: "fc3eabb5-c6c4-49e6-922a-6e551c455af5",
    calibration: "fc3eabb6-c6c4-49e6-922a-6e551c455af5"
  })
});

// src/integrations/mendi/commands.ts
function encodeMendiCommand(kind, input) {
  const names = kind === "sensor" ? ["read", "address", "data"] : kind === "imu" ? ["read", "address", "data"] : kind === "calibration" ? ["offset_l", "offset_r", "offset_p", "enable", "low_power_mode"] : void 0;
  if (!names || !input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new MendiError("input");
  const descriptors = Object.getOwnPropertyDescriptors(input);
  if (Reflect.ownKeys(input).length !== names.length || names.some((n) => !descriptors[n] || !("value" in descriptors[n])))
    throw new MendiError("input");
  const v = Object.fromEntries(
    names.map((name) => [name, descriptors[name].value])
  ), out = [];
  const uint = (n, max) => {
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0 || n > max)
      throw new MendiError("input");
    return n;
  };
  const boolean = (n) => {
    if (typeof n !== "boolean") throw new MendiError("input");
    return n ? 1 : 0;
  };
  const variable = (tag, n) => {
    out.push(tag);
    do {
      const b = n % 128;
      n = Math.floor(n / 128);
      out.push(b | (n ? 128 : 0));
    } while (n);
  };
  const fixed = (tag, n, float) => {
    const b = new Uint8Array(4), d = new DataView(b.buffer);
    if (float) d.setFloat32(0, n, true);
    else d.setUint32(0, n, true);
    out.push(tag, ...b);
  };
  if (kind === "sensor") {
    variable(8, boolean(v.read));
    variable(16, uint(v.address, 255));
    fixed(29, uint(v.data, 16777215), false);
  } else if (kind === "imu") {
    const data = v.data;
    if (!(data instanceof Uint8Array) || data.length > 10)
      throw new MendiError("input");
    const read = uint(v.read, 10);
    if (read > 0 && data.length) throw new MendiError("input");
    variable(8, read);
    variable(16, uint(v.address, 255));
    variable(26, data.length);
    out.push(...data);
  } else {
    for (const [i, k] of ["offset_l", "offset_r", "offset_p"].entries()) {
      const n = v[k];
      if (typeof n !== "number" || !Number.isFinite(n) || n < -127 || n > 127)
        throw new MendiError("input");
      fixed((i + 1) * 8 + 5, n, true);
    }
    variable(32, boolean(v.enable));
    variable(40, boolean(v.low_power_mode));
  }
  return Uint8Array.from(out);
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/mendi/client.ts
import { openCommandGattChannels } from "./command-gatt.js";
var kinds = Object.keys(mendiProtocol.characteristics);
var leases = /* @__PURE__ */ new WeakSet();
var infoService = "0000180a-0000-1000-8000-00805f9b34fb";
var firmwareCharacteristic = "00002a26-0000-1000-8000-00805f9b34fb";
var hardwareCharacteristic = "00002a27-0000-1000-8000-00805f9b34fb";
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new MendiError("input");
  return v;
};
var text = (v, max = 256) => {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f]/.test(v))
    throw new MendiError("input");
  return v;
};
function validateMendiOptions(input) {
  if (!input || !input.device || !input.expected || typeof input.onReading !== "function" || input.openLink !== void 0 && typeof input.openLink !== "function" || input.clock !== void 0 && typeof input.clock !== "function" || input.enableOpticalOnStart !== void 0 && typeof input.enableOpticalOnStart !== "boolean")
    throw new MendiError("input");
  const expected = Object.freeze({
    deviceId: text(input.expected.deviceId),
    firmware: text(input.expected.firmware, 128),
    hardware: text(input.expected.hardware, 128)
  });
  if (input.device.id !== expected.deviceId) throw new MendiError("ownership");
  const source = createSource({
    targetUserId: text(input.source?.targetUserId),
    connectionId: text(input.source?.connectionId),
    deviceId: expected.deviceId,
    transport: text(input.device.transport ?? "web-bluetooth", 64)
  });
  if (input.notifications !== void 0 && (!Array.isArray(input.notifications) || input.notifications.length > 6) || input.controls !== void 0 && (!Array.isArray(input.controls) || input.controls.length > 4))
    throw new MendiError("input");
  const notifications = [...input.notifications ?? ["frame"]], controls = [...input.controls ?? []];
  if (!notifications.length || notifications.length > 6 || new Set(notifications).size !== notifications.length || notifications.some((k) => !kinds.includes(k)) || new Set(controls).size !== controls.length || controls.some(
    (k) => !["sensor", "imu", "calibration", "optical"].includes(k)
  ))
    throw new MendiError("input");
  if (input.enableOpticalOnStart && !controls.includes("optical"))
    throw new MendiError("ownership");
  return {
    ...input,
    expected,
    source,
    notifications,
    controls,
    maxBytes: integer(input.maxBytes ?? 512, 1, 65536),
    maxFields: integer(input.maxFields ?? 128, 1, 4096),
    maxWriteBytes: integer(input.maxWriteBytes ?? 20, 1, 512),
    timeoutMs: integer(input.timeoutMs ?? 1e4, 1, 6e4),
    closeTimeoutMs: integer(input.closeTimeoutMs ?? 2e3, 1, 3e4),
    maxPendingReadings: integer(input.maxPendingReadings ?? 4, 1, 64),
    maxRetainedBytes: integer(input.maxRetainedBytes ?? 262144, 1, 67108864)
  };
}
async function requestMendiDevice(bluetooth) {
  const native = bluetooth ?? globalThis.navigator?.bluetooth;
  if (!native || !bluetooth && !globalThis.isSecureContext)
    throw new MendiError("input");
  return native.requestDevice({
    filters: [{ services: [mendiProtocol.service] }],
    optionalServices: [infoService]
  });
}
async function connectMendi(input) {
  const o = validateMendiOptions(input), life = new AbortController(), pending = /* @__PURE__ */ new Set(), cancels = /* @__PURE__ */ new Set();
  let link, closed = false, active = false, busy = false, terminal, closing, confirmedClose = false, opticalRequested = false;
  let received = 0, sequence = 0, pendingReadings = 0, retainedBytes = 0;
  const clock = o.clock ?? (() => performance.now()), normalize = (e) => e instanceof MendiError ? e : new MendiError("transport");
  const release = () => {
    if (closed && confirmedClose && pending.size === 0 && link)
      leases.delete(link);
  };
  const track = (promise) => {
    pending.add(promise);
    void promise.then(
      () => {
        pending.delete(promise);
        release();
      },
      () => {
        pending.delete(promise);
        release();
      }
    );
    return promise;
  };
  const check = () => {
    if (terminal || closed || o.signal?.aborted)
      throw terminal ?? new MendiError(o.signal?.aborted ? "aborted" : "closed");
  };
  const timed = (fn, ms = o.timeoutMs, interrupt = true) => new Promise((resolve, reject) => {
    let done = false;
    const finish = (error, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancels.delete(cancel);
      error ? reject(error) : resolve(value);
    };
    const cancel = (e) => finish(e), timer = setTimeout(() => finish(new MendiError("timeout")), ms);
    if (interrupt) cancels.add(cancel);
    try {
      const p = track(Promise.resolve().then(fn));
      void p.then(
        (v) => finish(void 0, v),
        (e) => finish(normalize(e))
      );
    } catch (e) {
      finish(normalize(e));
    }
  });
  const rawWrite = async (kind, bytes, cleanup = false) => {
    if (!cleanup) check();
    if (bytes.length > o.maxWriteBytes) throw new MendiError("capacity");
    await link.writeChannel(kind, bytes);
    if (!cleanup) check();
    return { kind, transportWriteCompleted: true, deviceStateConfirmed: false };
  };
  const shutdown = async () => {
    let opticalDisableWriteCompleted = false, notificationsStopped = !active;
    if (opticalRequested) {
      await rawWrite(
        "sensor",
        encodeMendiCommand("sensor", { read: false, address: 0, data: 0 }),
        true
      );
      opticalRequested = false;
      opticalDisableWriteCompleted = true;
    }
    if (active) {
      await link.unsubscribe();
      active = false;
      notificationsStopped = true;
    }
    return {
      notificationsStopped,
      opticalDisableWriteCompleted,
      nativeAcquisitionStopped: false
    };
  };
  const close = () => {
    if (closing) return closing;
    const deadline = performance.now() + o.closeTimeoutMs;
    const remaining = () => Math.max(1, Math.ceil(deadline - performance.now()));
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancels])
      cancel(terminal ?? new MendiError("closed"));
    return closing = Promise.resolve().then(async () => {
      let forced = pending.size > 0, receipt = {
        notificationsStopped: !active,
        opticalDisableWriteCompleted: false,
        nativeAcquisitionStopped: false
      };
      if (link && !forced) {
        try {
          receipt = await timed(shutdown, remaining(), false);
        } catch {
          forced = true;
        }
      }
      active = false;
      life.abort();
      if (link) {
        try {
          const result = await timed(
            async () => {
              const r = await link.close();
              confirmedClose = !r.forced && link.closed;
              release();
              return r;
            },
            remaining(),
            false
          );
          forced ||= result.forced;
        } catch {
          forced = true;
        }
      }
      release();
      return {
        ...receipt,
        forced: forced || !confirmedClose || pending.size > 0,
        linkClosed: confirmedClose
      };
    });
  };
  const fatal = (e) => {
    terminal ??= normalize(e);
    try {
      o.onError?.(terminal);
    } catch {
    }
    void close();
  };
  function aborted() {
    terminal ??= new MendiError("aborted");
    fatal(terminal);
  }
  const operation = async (fn) => {
    check();
    if (busy) throw new MendiError("busy");
    busy = true;
    try {
      return await timed(async () => {
        check();
        const result = await fn();
        check();
        return result;
      });
    } catch (e) {
      fatal(e);
      throw normalize(e);
    } finally {
      busy = false;
    }
  };
  function reading(kind, bytes) {
    check();
    const packet = decodeMendiMessage(kind, bytes, o), time = clock();
    if (!Number.isFinite(time)) throw new MendiError("format");
    check();
    received++;
    const fields = packet.fields.length + packet.nested.reduce((n, p) => n + p.fields.length, 0);
    return Object.freeze({
      source: o.source,
      sequence: sequence++,
      receivedTimeMs: time,
      clock: Object.freeze({
        kind: "host-receipt",
        unit: "ms",
        clockId: o.source.connectionId
      }),
      packet,
      retainedBytes: packet.raw.buffer.byteLength + 4096 + fields * 128 + packet.nested.length * 512
    });
  }
  const notification = (bytes, _time, channel) => {
    if (closed || !active) return;
    try {
      if (!o.notifications.includes(channel))
        throw new MendiError("format");
      const r = reading(channel, bytes);
      if (pendingReadings >= o.maxPendingReadings || retainedBytes + r.retainedBytes > o.maxRetainedBytes)
        throw new MendiError("capacity");
      pendingReadings++;
      retainedBytes += r.retainedBytes;
      let result;
      try {
        result = o.onReading(r);
      } catch (e) {
        pendingReadings--;
        retainedBytes -= r.retainedBytes;
        throw e;
      }
      void Promise.resolve(result).then(
        () => {
          pendingReadings--;
          retainedBytes -= r.retainedBytes;
        },
        (e) => {
          pendingReadings--;
          retainedBytes -= r.retainedBytes;
          fatal(e);
        }
      );
    } catch (e) {
      fatal(e);
    }
  };
  const grant = (name) => {
    check();
    if (!o.controls.includes(name)) throw new MendiError("ownership");
  };
  const optical2 = async (enabled) => {
    const r = await rawWrite(
      "sensor",
      encodeMendiCommand("sensor", { read: enabled, address: 0, data: 0 })
    );
    opticalRequested = enabled;
    return r;
  };
  if (o.signal?.aborted) throw new MendiError("aborted");
  o.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await timed(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fatal) : openCommandGattChannels(
        {
          device: o.device,
          expectedDeviceId: o.expected.deviceId,
          Error: MendiError,
          channels: kinds.map((kind) => ({
            id: kind,
            notify: o.notifications.includes(kind),
            allowEmptyNotifications: kind !== "frame",
            writeWithResponse: true,
            protocol: {
              service: mendiProtocol.service,
              command: mendiProtocol.characteristics[kind],
              response: mendiProtocol.characteristics[kind],
              maxWriteBytes: o.maxWriteBytes,
              maxNotifyBytes: o.maxBytes
            }
          }))
        },
        life.signal,
        fatal
      ));
      if (leases.has(candidate)) throw new MendiError("ownership");
      if (candidate.closed) throw new MendiError("closed");
      link = candidate;
      leases.add(candidate);
      if (closed) {
        const r = await candidate.close();
        confirmedClose = !r.forced && candidate.closed;
        release();
        throw new MendiError("closed");
      }
      if (candidate.id !== o.expected.deviceId || typeof candidate.unsubscribe !== "function" || typeof candidate.writeChannel !== "function")
        throw new MendiError("ownership");
      await candidate.ready;
      check();
    });
    const revision = async (characteristic) => {
      const bytes = await operation(
        () => link.read(infoService, characteristic, { maxBytes: 128 })
      );
      let value;
      try {
        value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        throw new MendiError("identity");
      }
      return { bytes, value };
    };
    const firmware = await revision(firmwareCharacteristic), hardware = await revision(hardwareCharacteristic);
    if (firmware.value !== o.expected.firmware || hardware.value !== o.expected.hardware)
      throw new MendiError("identity");
    const identity = Object.freeze({
      ...o.expected,
      firmwareBytes: firmware.bytes,
      hardwareBytes: hardware.bytes
    });
    const c = {
      source: o.source,
      identity,
      get closed() {
        return closed;
      },
      async start() {
        check();
        if (active) throw new MendiError("busy");
        return operation(async () => {
          active = true;
          await link.subscribe(notification);
          check();
          if (o.enableOpticalOnStart) await optical2(true);
        });
      },
      async stop() {
        return operation(shutdown);
      },
      close,
      async readMessage(kind) {
        if (!kinds.includes(kind)) throw new MendiError("input");
        return operation(async () => {
          const bytes = await link.read(
            mendiProtocol.service,
            mendiProtocol.characteristics[kind],
            { maxBytes: o.maxBytes, allowEmpty: kind !== "frame" }
          );
          check();
          return reading(kind, bytes);
        });
      },
      sensor(request) {
        grant("sensor");
        const bytes = encodeMendiCommand("sensor", request);
        const { address, data, read } = decodeMendiMessage(
          "sensor",
          bytes
        ).value;
        if (address === 0 && data === 0) grant("optical");
        return operation(async () => {
          const r = await rawWrite("sensor", bytes);
          if (address === 0 && data === 0) opticalRequested = read;
          return r;
        });
      },
      imu(request) {
        grant("imu");
        const bytes = encodeMendiCommand("imu", request);
        return operation(() => rawWrite("imu", bytes));
      },
      calibration(request) {
        grant("calibration");
        const bytes = encodeMendiCommand("calibration", request);
        return operation(() => rawWrite("calibration", bytes));
      },
      setOpticalEnabled(enabled) {
        grant("optical");
        if (typeof enabled !== "boolean") throw new MendiError("input");
        return operation(() => optical2(enabled));
      },
      stats: () => Object.freeze({
        received,
        pendingReadings,
        retainedBytes,
        active,
        terminalCode: terminal?.code
      })
    };
    return Object.freeze(c);
  } catch (e) {
    terminal ??= normalize(e);
    await close();
    throw terminal;
  }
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
var bound2 = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError("Invalid local buffer bounds");
  return value;
};
function callbackDevice(options) {
  options = { ...options };
  const capacity = bound2(options.maxBufferedReadings ?? 4, 1, 64), byteLimit = bound2(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (typeof options.connect !== "function" || typeof options.retainedBytes !== "function" || !options.routes || options.bufferWhileIdle !== void 0 && typeof options.bufferWhileIdle !== "boolean")
    throw new TypeError("Invalid callback source");
  const routes = /* @__PURE__ */ new Map();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (!Object.hasOwn(healthGetters, metric) || !route || typeof route.select !== "function" || route.start !== void 0 && typeof route.start !== "function" || route.stop !== void 0 && typeof route.stop !== "function")
      throw new TypeError("Invalid local route");
    routes.set(metric, Object.freeze({ ...route }));
  }
  if (!routes.size) throw new TypeError("At least one local metric is required");
  let current, opening = false;
  const stats = (s) => Object.freeze({
    retainedReadings: s ? s.count + (s.held ? 1 : 0) : 0,
    retainedBytes: s?.bytes ?? 0,
    received: s?.received ?? 0,
    delivered: s?.delivered ?? 0,
    ignored: s?.ignored ?? 0,
    discarded: s?.discarded ?? 0
  });
  function release(s, entry) {
    if (entry) {
      s.bytes -= entry.bytes;
      entry.ack();
    }
  }
  function shift(s) {
    if (!s.count) return;
    const entry = s.entries[s.head];
    s.entries[s.head] = void 0;
    s.head = (s.head + 1) % capacity;
    s.count--;
    return entry;
  }
  function clear(s) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    while (s.count) {
      s.discarded++;
      release(s, shift(s));
    }
  }
  async function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.wait?.reject(s.error);
    s.wait = void 0;
    clear(s);
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(s, error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")).catch(
      () => {
      }
    );
  };
  async function push(s, value) {
    if (s.closed) throw s.error ?? new LocalDeviceError("closed");
    s.received++;
    try {
      if (s.route && s.connection && s.route.select(value, s.connection) === void 0 || !s.route && options.bufferWhileIdle === false) {
        s.ignored++;
        return;
      }
      const bytes = bound2(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes > byteLimit)
        throw new LocalDeviceError("capacity");
      let ack;
      const credit = new Promise((resolve) => ack = resolve), entry = { value, bytes, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes;
      s.wait?.resolve();
      s.wait = void 0;
      await credit;
    } catch (error) {
      fail(s, error);
      throw error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error");
    }
  }
  async function take(s, route) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    for (; ; ) {
      if (s.closed) throw s.error ?? new LocalDeviceError("closed");
      const entry = shift(s);
      if (entry) {
        let data;
        try {
          data = route.select(entry.value, s.connection);
          if (data && typeof data.then === "function")
            throw new LocalDeviceError("invalid-output");
        } catch (error) {
          release(s, entry);
          fail(s, error);
          throw error;
        }
        if (data === void 0) {
          s.ignored++;
          release(s, entry);
          continue;
        }
        s.held = entry;
        s.delivered++;
        return { entry, data };
      }
      await new Promise((resolve, reject) => s.wait = { resolve, reject });
    }
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.closed || s.connection !== context.session || !route) throw new LocalDeviceError("closed");
    if (s.busy) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.busy = true;
    s.route = route;
    const aborted = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", aborted, { once: true });
    try {
      await route.start?.(s.connection);
      if (context.signal.aborted || s.closed) throw s.error ?? new LocalDeviceError("aborted");
      while (!s.closed) {
        const { entry, data } = await take(s, route);
        yield healthReading(data, entry.value);
      }
      if (s.error) throw s.error;
    } finally {
      try {
        if (!s.closed) s.lastStop = await route.stop?.(s.connection);
      } catch (error) {
        fail(s, error);
        throw error;
      } finally {
        context.signal.removeEventListener("abort", aborted);
        if (s.held) {
          release(s, s.held);
          s.held = void 0;
        }
        if (options.bufferWhileIdle === false) clear(s);
        s.route = void 0;
        s.busy = false;
      }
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
      if (!current?.connection || current.closed || current.connection.closed)
        throw new LocalDeviceError("closed");
      return current.connection;
    },
    bufferStats: () => stats(current),
    get lastStopResult() {
      return current?.lastStop;
    },
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  const definition = {
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (opening || current && (!current.closed || current.closePending))
        throw new LocalDeviceError("busy");
      opening = true;
      const s = {
        life: new AbortController(),
        closed: false,
        busy: false,
        closePending: false,
        entries: new Array(capacity),
        head: 0,
        count: 0,
        bytes: 0,
        received: 0,
        delivered: 0,
        ignored: 0,
        discarded: 0
      };
      current = s;
      const aborted = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", aborted, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const connection = await options.connect(
          input,
          { push: (value) => push(s, value), fail: (error) => fail(s, error) },
          s.life.signal
        );
        if (s.closed || context.signal.aborted) {
          s.lastClose = await connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.connection = connection;
        return healthReady(connection);
      } catch (error) {
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        opening = false;
        context.signal.removeEventListener("abort", aborted);
      }
    },
    async disconnect(context) {
      const s = current;
      if (s && s.connection === context.session) await close(s);
    }
  };
  return Object.freeze(definition);
}

// src/integrations/mendi/device.ts
var optical = (f) => ({
  left: { ir: f.ir_l, red: f.red_l, ambient: f.amb_l },
  right: { ir: f.ir_r, red: f.red_r, ambient: f.amb_r },
  pulse: { ir: f.ir_p, red: f.red_p, ambient: f.amb_p }
});
function nirs(r) {
  if (r.packet.kind === "frame" && r.packet.present.some((k) => /^(ir|red|amb)_/.test(k)))
    return {
      channels: optical(r.packet.value),
      unit: "native-count",
      clock: r.clock,
      encoded: r.packet.present
    };
}
function ppg(r) {
  if (r.packet.kind === "frame" && r.packet.present.some((k) => ["ir_p", "red_p", "amb_p"].includes(k)))
    return {
      pulse: optical(r.packet.value).pulse,
      unit: "native-count",
      clock: r.clock,
      encoded: r.packet.present
    };
}
function accelerometer(r) {
  if (r.packet.kind === "frame" && r.packet.present.some((k) => k.startsWith("acc_")))
    return {
      x: r.packet.value.acc_x,
      y: r.packet.value.acc_y,
      z: r.packet.value.acc_z,
      unit: "native-count",
      clock: r.clock,
      encoded: r.packet.present
    };
}
function gyroscope(r) {
  if (r.packet.kind === "frame" && r.packet.present.some((k) => k.startsWith("ang_")))
    return {
      x: r.packet.value.ang_x,
      y: r.packet.value.ang_y,
      z: r.packet.value.ang_z,
      unit: "native-count",
      clock: r.clock,
      encoded: r.packet.present
    };
}
function temperature(r) {
  if (r.packet.kind === "frame" && r.packet.present.includes("temp"))
    return {
      value: r.packet.value.temp,
      unit: "degC",
      clock: r.clock
    };
}
function power(r) {
  if (r.packet.kind === "adc" && r.packet.present.length)
    return {
      voltageMv: r.packet.value.voltage,
      charging: r.packet.value.charging,
      usb: r.packet.value.usb,
      clock: r.clock,
      encoded: r.packet.present
    };
}
var selectors = {
  nirs,
  ppg,
  accelerometer,
  gyroscope,
  temperature,
  power,
  events: (r) => r
};
function mendiDevice(options) {
  const o = validateMendiOptions({ ...options, onReading: () => {
  } }), routes = {};
  for (const key of [
    "events",
    ...o.notifications.includes("frame") ? ["nirs", "ppg", "accelerometer", "gyroscope", "temperature"] : [],
    ...o.notifications.includes("adc") ? ["power"] : []
  ]) {
    routes[key] = {
      select: selectors[key],
      start: (c) => c.start(),
      stop: (c) => c.stop()
    };
  }
  const base = callbackDevice({
    id: "mendi-v4",
    transport: o.source.transport,
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    retainedBytes: (r) => r.retainedBytes,
    routes,
    connect: async (setup, callbacks, signal) => {
      if (!setup || typeof setup !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(setup)) || Reflect.ownKeys(setup).length)
        throw new MendiError("ownership");
      return connectMendi({
        ...o,
        signal,
        onReading: callbacks.push,
        onError: callbacks.fail
      });
    }
  });
  const invoke = async (context, fn) => {
    if (context.signal.aborted) throw new MendiError("aborted");
    const abort = () => {
      void context.session.close();
    };
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      return await fn();
    } finally {
      context.signal.removeEventListener("abort", abort);
    }
  };
  const single = (input, key) => {
    if (!input || typeof input !== "object" || Reflect.ownKeys(input).length !== 1)
      throw new MendiError("input");
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !("value" in descriptor)) throw new MendiError("input");
    return descriptor.value;
  };
  return Object.freeze(
    Object.assign({}, base, {
      commands: Object.freeze({
        readMessage: (request, context) => invoke(
          context,
          () => context.session.readMessage(
            single(request, "kind")
          )
        ),
        setOpticalEnabled: (request, context) => invoke(
          context,
          () => context.session.setOpticalEnabled(single(request, "enabled"))
        ),
        sensor: (request, context) => invoke(context, () => context.session.sensor(request)),
        imu: (request, context) => invoke(context, () => context.session.imu(request)),
        calibration: (request, context) => invoke(context, () => context.session.calibration(request))
      })
    })
  );
}
export {
  MendiError,
  connectMendi,
  decodeMendiMessage,
  encodeMendiCommand,
  mendiDevice,
  mendiProtocol,
  requestMendiDevice
};
