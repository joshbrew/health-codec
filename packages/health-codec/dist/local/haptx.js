// src/integrations/haptx/ros/reader.ts
import { snapshotNativeRecord } from "./native-record.js";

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

// src/integrations/haptx/ros/schema.ts
var haptxRosSchema = Object.freeze({
  Time: { sec: "int32", nanosec: "nanosec" },
  Header: { stamp: "Time", frame_id: "string" },
  Vector3: { x: "float64", y: "float64", z: "float64" },
  Quaternion: { x: "float64", y: "float64", z: "float64", w: "float64" },
  Transform: { translation: "Vector3", rotation: "Quaternion" },
  TransformStamped: {
    header: "Header",
    child_frame_id: "string",
    transform: "Transform"
  },
  BiotacNormalized: { side: "string", values: "float64[5]", header: "Header" },
  FingerBrakeState: { name: "string[]", activated: "bool[]", header: "Header" },
  FullHandState: {
    brakes: "FingerBrakeState",
    tactors: "TactorState",
    tactor_groups: "TactorGroupState"
  },
  HaptxState: {
    th: "TransformStamped",
    ff: "TransformStamped",
    mf: "TransformStamped",
    rf: "TransformStamped",
    lf: "TransformStamped"
  },
  TactorGroupState: { tactor_group: "string[]", inflation: "float64[]" },
  TactorState: {
    tactor_id: "int32[]",
    inflation: "float64[]",
    header: "Header"
  },
  SetProfileRequest: { length: "float64", breadth: "float64" },
  SetProfileResponse: { message: "string" }
});
for (const value of Object.values(haptxRosSchema)) Object.freeze(value);

// src/integrations/haptx/ros/reader.ts
var HaptxRosError = class extends Error {
  constructor(code) {
    super(`HaptX ROS: ${code}`);
    this.code = code;
    this.name = "HaptxRosError";
  }
  code;
};
var fail = (code) => {
  throw new HaptxRosError(code);
};
function haptxRosDecodeLimits(options) {
  const o = hapticsFields(
    options,
    ["maxBytes", "maxValues", "maxDepth", "maxArrayLength"],
    () => new HaptxRosError("input")
  );
  const bound2 = (key, fallback, max) => {
    const n = o[key] === void 0 ? fallback : o[key];
    if (!Number.isSafeInteger(n) || n < 1 || n > max)
      return fail("input");
    return n;
  };
  return {
    maxBytes: bound2("maxBytes", 1048576, 16777216),
    maxValues: bound2("maxValues", 65536, 1e6),
    maxDepth: bound2("maxDepth", 32, 64),
    maxArray: bound2("maxArrayLength", 4096, 65536)
  };
}
function snapshotHaptxRosInput(input, options) {
  return snapshotNativeRecord(input, haptxRosDecodeLimits(options), fail);
}
function validate(type, v) {
  const vector = type.match(/^(.*)\[(\d*)\]$/);
  if (vector) {
    const scalar = vector[1], fixed = vector[2] ? Number(vector[2]) : void 0, expected = scalar === "float64" ? Float64Array.prototype : scalar === "int32" ? Int32Array.prototype : void 0;
    if (!Array.isArray(v) && (!expected || !v || typeof v !== "object" || Object.getPrototypeOf(v) !== expected))
      return fail("format");
    const seq = v;
    if (fixed !== void 0 && seq.length !== fixed) return fail("format");
    for (let i = 0; i < seq.length; i++) validate(scalar, seq[i]);
    return;
  }
  if (type === "float64") {
    if (typeof v !== "number") fail("format");
    return;
  }
  if (type === "string") {
    if (typeof v !== "string") fail("format");
    return;
  }
  if (type === "bool") {
    if (typeof v !== "boolean") fail("format");
    return;
  }
  if (type === "int32" || type === "nanosec") {
    if (!Number.isInteger(v) || v < (type === "int32" ? -2147483648 : 0) || v > (type === "int32" ? 2147483647 : 999999999))
      fail("format");
    return;
  }
  if (!v || typeof v !== "object" || Array.isArray(v) || ArrayBuffer.isView(v))
    return fail("format");
  const fields2 = haptxRosSchema[type];
  if (!fields2) return fail("input");
  const obj = v;
  for (const [key, field] of Object.entries(fields2)) {
    if (!Object.hasOwn(obj, key)) return fail("format");
    validate(field, obj[key]);
  }
  const pair = type === "FingerBrakeState" ? ["name", "activated"] : type === "TactorState" ? ["tactor_id", "inflation"] : type === "TactorGroupState" ? ["tactor_group", "inflation"] : void 0;
  if (pair) {
    const ids = obj[pair[0]], values = obj[pair[1]];
    if (ids.length !== values.length || new Set(ids).size !== ids.length)
      return fail("format");
  }
}
function checkedHaptxRosValue(type, value) {
  validate(type, value);
  return value;
}
function decodeHaptxRosRecord(type, input, options = {}) {
  if (typeof type !== "string" || !Object.hasOwn(haptxRosSchema, type))
    return fail("input");
  try {
    const { value } = snapshotHaptxRosInput(input, options);
    validate(type, value);
    return Object.freeze({
      type,
      data: value,
      raw: Object.freeze({ value })
    });
  } catch (error) {
    if (error instanceof HaptxRosError) throw error;
    return fail("format");
  }
}

// src/integrations/haptx/ros/device.ts
import { callbackDevice, LocalDeviceError } from "../api/callback.js";
import { healthReading } from "../api/index.js";

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text2) {
  let length = 0;
  for (const c of text2) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/integrations/haptx/ros/device.ts
var HaptxRosDeviceError = class extends Error {
  constructor(code) {
    super(`HaptX ROS device: ${code}`);
    this.code = code;
    this.name = "HaptxRosDeviceError";
  }
  code;
};
var fail2 = (code) => {
  throw new HaptxRosDeviceError(code);
};
var fields = (input, keys) => hapticsFields(input, keys, () => new HaptxRosDeviceError("input"));
var text = (v, empty = false) => typeof v === "string" && v.length <= 256 && (empty || v.length > 0) && !/[\x00-\x1f\x7f]/.test(v);
var kinds = [
  "HaptxState",
  "BiotacNormalized",
  "FingerBrakeState",
  "FullHandState",
  "TactorGroupState",
  "TactorState"
];
var fingers = ["th", "ff", "mf", "rf", "lf"];
var owners = /* @__PURE__ */ new WeakMap();
function bound(v, fallback, max) {
  const n = v === void 0 ? fallback : v;
  if (!Number.isSafeInteger(n) || n < 1 || n > max)
    return fail2("input");
  return n;
}
function bindings(input) {
  const value = snapshotHaptxRosInput(input, {
    maxBytes: 65536,
    maxValues: 4096,
    maxDepth: 12,
    maxArrayLength: 32
  }).value;
  if (!Array.isArray(value) || !value.length || value.length > 32)
    return fail2("input");
  const ids = /* @__PURE__ */ new Set(), topics = /* @__PURE__ */ new Set();
  for (const item of value) {
    const b = fields(item, ["id", "type", "topic", "publisherId", "frames"]);
    if (typeof b.id !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(b.id) || !text(b.topic) || !/^\/(?:[A-Za-z_][A-Za-z0-9_]*)(?:\/[A-Za-z_][A-Za-z0-9_]*)*$/.test(
      b.topic
    ) || !text(b.publisherId) || !kinds.includes(b.type) || ids.has(b.id) || topics.has(b.topic))
      return fail2("input");
    ids.add(b.id);
    topics.add(b.topic);
    if (b.type === "HaptxState") {
      if (b.frames !== "preserve") {
        const f = fields(b.frames, fingers);
        if (Object.keys(f).length !== 5) return fail2("input");
        for (const key of fingers) {
          const pair = fields(f[key], ["parent", "child"]);
          if (Object.keys(pair).length !== 2 || !text(pair.parent, true) || !text(pair.child, true))
            return fail2("input");
        }
      }
    } else if (b.frames !== void 0) return fail2("input");
  }
  return value;
}
function same(a, b) {
  if (a.length !== b.length) return false;
  return a.every((x) => {
    const y = b.find((y2) => y2.id === x.id);
    if (!y || x.type !== y.type || x.topic !== y.topic || x.publisherId !== y.publisherId)
      return false;
    if (x.type !== "HaptxState") return true;
    if (y.type !== "HaptxState") return false;
    const left = x.frames, right = y.frames;
    return left === "preserve" ? right === "preserve" : right !== "preserve" && fingers.every(
      (k) => left[k].parent === right[k].parent && left[k].child === right[k].child
    );
  });
}
var Session = class _Session {
  constructor(config, onFailure) {
    this.config = config;
    this.onFailure = onFailure;
  }
  config;
  onFailure;
  native;
  descriptor;
  closed = false;
  validated = 0;
  lastSequence = 0;
  lastReceivedMonotonicNs;
  lastFailure;
  lastCloseResult;
  closing;
  nativeClosing;
  earlySubscription;
  error(code) {
    this.lastFailure = code;
    return fail2(code);
  }
  receipt(input) {
    const r = snapshotHaptxRosInput(input, {
      maxBytes: 65536,
      maxValues: 4096,
      maxDepth: 12
    }).value;
    const expected = this.descriptor?.subscriptionId ?? this.earlySubscription;
    if (!r || r.sourceId !== this.config.request.sourceId || !text(r.subscriptionId) || expected && r.subscriptionId !== expected || typeof r.forced !== "boolean" || typeof r.subscriptionsClosed !== "boolean" || !r.forced && !r.subscriptionsClosed)
      return fail2("format");
    return r;
  }
  report(native) {
    this.lastCloseResult = Object.freeze({
      status: "reported",
      forced: native.forced,
      native
    });
    if (!native.forced && owners.get(this.config.host) === this)
      owners.delete(this.config.host);
  }
  cleanup() {
    if (this.nativeClosing) return this.nativeClosing;
    if (!this.native) {
      this.lastCloseResult ??= Object.freeze({
        status: "unconfirmed",
        forced: true,
        code: "source"
      });
      return Promise.resolve();
    }
    this.nativeClosing = Promise.resolve().then(async () => {
      try {
        this.report(this.receipt(await this.native.close()));
      } catch (error) {
        this.lastCloseResult = Object.freeze({
          status: "unconfirmed",
          forced: true,
          code: error instanceof HaptxRosDeviceError || error instanceof HaptxRosError ? "format" : "source"
        });
      }
    });
    return this.nativeClosing;
  }
  close() {
    if (this.closing) return this.closing;
    this.closed = true;
    this.closing = Promise.resolve().then(async () => {
      let timer;
      try {
        await Promise.race([
          this.cleanup(),
          new Promise((resolve) => {
            timer = setTimeout(() => {
              this.lastCloseResult = Object.freeze({
                status: "unconfirmed",
                forced: true,
                code: "deadline"
              });
              resolve();
            }, this.config.closeTimeoutMs);
          })
        ]);
      } finally {
        clearTimeout(timer);
      }
    });
    return this.closing;
  }
  async open(push, signal) {
    if (signal.aborted) return this.error("aborted");
    const owner = owners.get(this.config.host);
    if (owner)
      return this.error(
        owner instanceof _Session && owner.lastCloseResult?.forced ? "ownership" : "busy"
      );
    owners.set(this.config.host, this);
    const abort = () => {
      void this.close();
    };
    signal.addEventListener("abort", abort, { once: true });
    const fault = (code) => {
      this.lastFailure = code;
      this.onFailure(
        new LocalDeviceError(
          code === "capacity" ? "capacity" : code === "source" ? "source-error" : "invalid-output"
        )
      );
      void this.close();
    };
    try {
      const native = await this.config.open.call(
        this.config.host,
        this.config.request,
        {
          push: async (input) => {
            if (this.closed || signal.aborted) return this.error("closed");
            try {
              const snapshot = snapshotHaptxRosInput(input, this.config.decode), r = snapshot.value;
              const binding = this.config.bindingsById.get(r?.bindingId ?? "");
              if (!r || r.sourceId !== this.config.request.sourceId || !text(r.subscriptionId) || !binding || r.topic !== binding.topic || r.publisherId !== binding.publisherId || r.messageType !== `haptx_interfaces/msg/${binding.type}` || this.descriptor && r.subscriptionId !== this.descriptor.subscriptionId || this.earlySubscription && r.subscriptionId !== this.earlySubscription)
                return this.error("identity");
              if (!Number.isSafeInteger(r.sequence) || r.sequence <= this.lastSequence || typeof r.receivedMonotonicNs !== "bigint" || r.receivedMonotonicNs < 0n || r.receivedMonotonicNs > 18446744073709551615n || this.lastReceivedMonotonicNs !== void 0 && r.receivedMonotonicNs < this.lastReceivedMonotonicNs)
                return this.error("identity");
              checkedHaptxRosValue(binding.type, r.message);
              if (binding.type === "HaptxState" && binding.frames !== "preserve") {
                const pose = r.message;
                for (const k of fingers)
                  if (pose[k].header.frame_id !== binding.frames[k].parent || pose[k].child_frame_id !== binding.frames[k].child)
                    return this.error("identity");
              }
              this.earlySubscription ??= r.subscriptionId;
              this.lastSequence = r.sequence;
              this.lastReceivedMonotonicNs = r.receivedMonotonicNs;
              this.validated++;
              await push(r, snapshot.bytes);
            } catch (error) {
              const code = error instanceof HaptxRosDeviceError ? error.code : error instanceof HaptxRosError ? error.code === "capacity" ? "capacity" : "format" : error instanceof LocalDeviceError ? error.code === "capacity" ? "capacity" : "closed" : "source";
              fault(code);
              throw new HaptxRosDeviceError(code);
            }
          },
          fail: () => fault("source")
        },
        signal
      );
      this.native = native;
      if (!native || typeof native.close !== "function")
        return this.error("format");
      const d = snapshotHaptxRosInput(native.descriptor, {
        maxBytes: 65536,
        maxValues: 4096,
        maxDepth: 12,
        maxArrayLength: 32
      }).value;
      if (!d || d.sourceId !== this.config.request.sourceId || !text(d.subscriptionId) || !same(this.config.request.bindings, bindings(d.bindings)) || this.earlySubscription && this.earlySubscription !== d.subscriptionId)
        return this.error("identity");
      this.descriptor = d;
      if (this.closed || signal.aborted || native.closed) {
        await this.cleanup();
        return this.error("closed");
      }
      return this;
    } catch (error) {
      this.lastFailure = error instanceof HaptxRosDeviceError ? error.code : error instanceof HaptxRosError ? "format" : "source";
      if (!this.native && error && typeof error === "object") {
        const result = Object.getOwnPropertyDescriptor(error, "closeResult");
        if (result && "value" in result)
          try {
            this.report(this.receipt(result.value));
          } catch {
          }
      }
      await this.close();
      throw error instanceof HaptxRosDeviceError ? error : new HaptxRosDeviceError(
        error instanceof HaptxRosError ? "format" : "source"
      );
    } finally {
      if (this.closed) signal.removeEventListener("abort", abort);
    }
  }
};
function haptxRosDevice(options) {
  const o = fields(options, [
    "host",
    "sourceId",
    "bindings",
    "decode",
    "maxBufferedReadings",
    "maxBufferedBytes",
    "closeTimeoutMs"
  ]);
  const apiDescriptor = o.host && typeof o.host === "object" ? Object.getOwnPropertyDescriptor(o.host, "api") : void 0;
  let open, prototype = o.host;
  for (let depth = 0; prototype && typeof prototype === "object" && depth < 8; depth++, prototype = Object.getPrototypeOf(prototype)) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, "open");
    if (descriptor) {
      open = "value" in descriptor ? descriptor.value : void 0;
      break;
    }
  }
  if (!o.host || typeof o.host !== "object" || typeof open !== "function" || !apiDescriptor || !("value" in apiDescriptor) || !apiDescriptor.value || typeof apiDescriptor.value !== "object" || !text(o.sourceId))
    return fail2("input");
  try {
    utf8Length(o.sourceId);
  } catch {
    return fail2("input");
  }
  const selected = bindings(o.bindings), decode = Object.freeze({
    ...fields(o.decode === void 0 ? {} : o.decode, [
      "maxBytes",
      "maxValues",
      "maxDepth",
      "maxArrayLength"
    ])
  });
  haptxRosDecodeLimits(decode);
  const request = Object.freeze({ sourceId: o.sourceId, bindings: selected }), config = {
    host: o.host,
    open,
    request,
    bindingsById: new Map(selected.map((b) => [b.id, b])),
    decode,
    closeTimeoutMs: bound(o.closeTimeoutMs, 5e3, 3e4)
  }, bytes = /* @__PURE__ */ new WeakMap();
  let last;
  const routes = {
    events: { select: (r) => r },
    ...selected.some((b) => b.type === "HaptxState") ? {
      activity: {
        select: (r) => r.messageType === "haptx_interfaces/msg/HaptxState" ? r : void 0
      }
    } : {}
  };
  const bridge = callbackDevice({
    id: "haptx-ros",
    transport: "ros2-host",
    routes,
    retainedBytes: (r) => bytes.get(r) ?? 0,
    maxBufferedReadings: bound(o.maxBufferedReadings, 4, 64),
    maxBufferedBytes: bound(o.maxBufferedBytes, 1048576, 67108864),
    connect: async (input, callbacks, signal) => {
      const start = fields(input ?? {}, ["signal"]);
      assertHapticsSignal(start.signal, () => new HaptxRosDeviceError("input"));
      const owner = owners.get(config.host);
      if (owner) {
        const code = owner instanceof Session && owner.lastCloseResult?.forced ? "ownership" : "busy";
        if (owner === last && last) last.lastFailure = code;
        return fail2(code);
      }
      const s = last = new Session(config, callbacks.fail);
      return s.open((r, n) => {
        bytes.set(r, n);
        return callbacks.push(r);
      }, signal);
    }
  });
  return Object.freeze({
    ...bridge,
    getProfile(r, c) {
      fields(r ?? {}, []);
      const connection = bridge.api.connection();
      if (c.signal.aborted) return fail2("aborted");
      if (c.session !== connection) return fail2("closed");
      const d = connection.descriptor;
      return healthReading(d, d);
    },
    api: Object.freeze({
      native: apiDescriptor.value,
      connection: () => bridge.api.connection().native,
      stats: () => Object.freeze({
        ...bridge.api.bufferStats(),
        validated: last?.validated ?? 0,
        lastSequence: last?.lastSequence ?? 0,
        lastReceivedMonotonicNs: last?.lastReceivedMonotonicNs
      }),
      get lastCloseResult() {
        return last?.lastCloseResult;
      },
      get lastFailure() {
        return last?.lastFailure;
      }
    })
  });
}

// src/local/haptx.ts
function haptxRosTopic(side, channel) {
  if (!["rh", "lh"].includes(side) || ![
    "brake_state",
    "tactor_state",
    "tactor_group_state",
    "hand_state"
  ].includes(channel))
    throw new HaptxRosError("input");
  return `/haptx/${side}/${channel}`;
}
export {
  HaptxRosDeviceError,
  HaptxRosError,
  decodeHaptxRosRecord,
  haptxRosDevice,
  haptxRosSchema,
  haptxRosTopic
};
