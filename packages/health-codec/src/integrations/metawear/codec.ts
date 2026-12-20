import {
  MetaWearError,
  type MetaWearContext,
  type MetaWearPacket,
  type MetaWearFusionOutput,
} from "./types.js";
export const metaWearProtocol = Object.freeze({
  service: "326a9000-85cb-9195-d9dd-464cfbbae75a",
  command: "326a9001-85cb-9195-d9dd-464cfbbae75a",
  response: "326a9006-85cb-9195-d9dd-464cfbbae75a",
  maxWriteBytes: 20,
  maxNotifyBytes: 20,
});
export const metaWearDiscovery = Object.freeze([
  1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 15, 17, 18, 19, 20, 21, 22, 25, 254,
]);
export const metaWearFusionOutputs = Object.freeze([
  "correctedAccelerometer",
  "correctedGyroscope",
  "correctedMagnetometer",
  "quaternion",
  "euler",
  "gravity",
  "linearAcceleration",
] as const);
export function metaWearInteger(n: number, min = 0, max = 255) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new MetaWearError("input");
  return n;
}
/** Native single ATT command;register includes its read/silent flags. No splitting/coalescing. */
export function encodeMetaWearRegister(
  module: number,
  register: number,
  data: Uint8Array = new Uint8Array(),
): Uint8Array {
  metaWearInteger(module, 1);
  metaWearInteger(register);
  if (!(data instanceof Uint8Array) || data.length > 18)
    throw new MetaWearError("input");
  return Uint8Array.of(module, register, ...data);
}
function checkContext(c: MetaWearContext) {
  if (!c || typeof c !== "object") throw new MetaWearError("input");
  if (
    c.accelerometer &&
    (![1, 4].includes(c.accelerometer.implementation) ||
      ![2, 4, 8, 16].includes(c.accelerometer.rangeG))
  )
    throw new MetaWearError("input");
  if (
    c.gyroscope &&
    (![0, 1].includes(c.gyroscope.implementation) ||
      ![125, 250, 500, 1000, 2000].includes(c.gyroscope.rangeDps))
  )
    throw new MetaWearError("input");
  if (
    c.magnetometer &&
    (c.magnetometer.implementation !== 0 ||
      !Number.isInteger(c.magnetometer.revision) ||
      c.magnetometer.revision < 0 ||
      c.magnetometer.revision > 255)
  )
    throw new MetaWearError("input");
  if (
    c.temperatureDrivers &&
    (!Array.isArray(c.temperatureDrivers) ||
      c.temperatureDrivers.length > 16 ||
      c.temperatureDrivers.some(
        (n) => !Number.isInteger(n) || n < 0 || n > 255,
      ))
  )
    throw new MetaWearError("input");
}
/** Pure worker-safe decoder. Copies at most20 wire bytes once;IEEE float words and unknown payloads survive in raw. No timestamps or lost-sample estimates invented. */
export function decodeMetaWearPacket(
  input: Uint8Array,
  context: MetaWearContext = {},
): MetaWearPacket {
  checkContext(context);
  if (!(input instanceof Uint8Array) || input.length < 2 || input.length > 20)
    throw new MetaWearError("format");
  const raw = input.slice(),
    module = raw[0],
    register = raw[1],
    base = { module, register, raw },
    payload = raw.subarray(2),
    v = new DataView(raw.buffer);
  const exact = (n: number) => {
    if (payload.length !== n) throw new MetaWearError("format");
  };
  if (register === 128) {
    if (payload.length === 1) throw new MetaWearError("format");
    return {
      kind: "module",
      module,
      register,
      present: payload.length > 0,
      implementation: payload[0],
      revision: payload[1],
      extra: payload.subarray(2),
      raw,
    };
  }
  let sensor: "accelerometer" | "gyroscope" | "magnetometer" | undefined,
    scale = 1,
    packed = false;
  if (module === 3 && context.accelerometer) {
    const c = context.accelerometer,
      p = c.implementation === 1 ? 28 : 5;
    if (register === 4 || register === p) {
      sensor = "accelerometer";
      scale = 32768 / c.rangeG;
      packed = register === p;
    }
  }
  if (module === 19 && context.gyroscope) {
    const c = context.gyroscope,
      p = c.implementation === 0 ? 7 : 5,
      d = c.implementation === 0 ? 5 : 4;
    if (register === d || register === p) {
      sensor = "gyroscope";
      scale = (16.4 * 2000) / c.rangeDps;
      packed = register === p;
    }
  }
  if (
    module === 21 &&
    context.magnetometer &&
    (register === 5 || (register === 9 && context.magnetometer.revision >= 1))
  ) {
    sensor = "magnetometer";
    scale = 16;
    packed = register === 9;
  }
  if (sensor) {
    exact(packed ? 18 : 6);
    const counts = new Int16Array(payload.length / 2),
      values = new Float64Array(counts.length);
    for (let i = 0; i < counts.length; i++) {
      counts[i] = v.getInt16(2 + i * 2, true);
      values[i] = counts[i] / scale;
    }
    return {
      ...base,
      kind: "vector",
      sensor,
      axes: ["x", "y", "z"],
      counts,
      values,
      rows: packed ? 3 : 1,
      unit:
        sensor === "accelerometer"
          ? "g"
          : sensor === "gyroscope"
            ? "deg/s"
            : "uT",
      countsPerUnit: scale,
    };
  }
  if (module === 25 && register >= 4 && register <= 10) {
    const output: MetaWearFusionOutput = metaWearFusionOutputs[register - 4],
      corrected = register <= 6,
      count = register === 7 || register === 8 ? 4 : 3;
    exact(count * 4 + (corrected ? 1 : 0));
    const values = new Float32Array(count),
      finite = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      values[i] = v.getFloat32(2 + i * 4, true);
      finite[i] = Number.isFinite(values[i]) ? 1 : 0;
    }
    return {
      kind: "fusion",
      module,
      register,
      output,
      values,
      finite,
      fields:
        register === 7
          ? ["w", "x", "y", "z"]
          : register === 8
            ? ["heading", "pitch", "roll", "yaw"]
            : ["x", "y", "z"],
      unit:
        register === 4
          ? "mg"
          : register === 5
            ? "deg/s"
            : register === 6
              ? "uT"
              : register === 7
                ? "unitless"
                : register === 8
                  ? "deg"
                  : "m/s2",
      accuracy: corrected ? payload[12] : undefined,
      raw,
    };
  }
  if (module === 25 && register === 139) {
    exact(3);
    return {
      kind: "calibration",
      module,
      register,
      accelerometer: payload[0],
      gyroscope: payload[1],
      magnetometer: payload[2],
      raw,
    };
  }
  if (module === 4 && register === 129) {
    exact(3);
    const nativeValue = v.getInt16(3, true);
    return {
      ...base,
      kind: "scalar",
      sensor: "temperature",
      channel: payload[0],
      driver: context.temperatureDrivers?.[payload[0]],
      nativeValue,
      value: nativeValue / 8,
      unit: "degC",
    };
  }
  if (module === 18 && (register === 1 || register === 2)) {
    exact(4);
    const nativeValue =
      register === 1 ? v.getUint32(2, true) : v.getInt32(2, true);
    return {
      ...base,
      kind: "scalar",
      sensor: register === 1 ? "pressure" : "altitude",
      nativeValue,
      value: nativeValue / 256,
      unit: register === 1 ? "Pa" : "m",
    };
  }
  if (module === 20 && register === 3) {
    exact(4);
    const nativeValue = v.getUint32(2, true);
    return {
      ...base,
      kind: "scalar",
      sensor: "illuminance",
      nativeValue,
      value: nativeValue / 1000,
      unit: "lx",
    };
  }
  if (module === 17 && register === 140) {
    exact(3);
    return {
      kind: "battery",
      module,
      register,
      percent: payload[0],
      millivolts: v.getUint16(3, true),
      raw,
    };
  }
  if (module === 1 && register === 1) {
    exact(1);
    return { kind: "switch", module, register, value: payload[0], raw };
  }
  if (module === 11 && register === 132) {
    exact(5);
    return {
      kind: "log-clock",
      module,
      register,
      tick: v.getUint32(2, true),
      resetUid: payload[4],
      raw,
    };
  }
  if (module === 11 && register === 7) {
    if (payload.length !== 9 && payload.length !== 18)
      throw new MetaWearError("format");
    const entries = [];
    for (let p = 2; p < raw.length; p += 9)
      entries.push({
        loggerId: raw[p] & 31,
        resetUid: raw[p] >>> 5,
        tick: v.getUint32(p + 1, true),
        data: raw.subarray(p + 5, p + 9),
      });
    return { kind: "logs", module, register, entries, raw };
  }
  return { ...base, kind: "register", payload };
}
