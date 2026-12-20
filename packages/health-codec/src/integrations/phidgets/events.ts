import {
  PhidgetError,
  type PhidgetKind,
  type PhidgetEvent,
  type PhidgetScalarEvent,
  type PhidgetConfiguration,
} from "./types.js";
export const phidgetKinds = Object.freeze([
  "VoltageRatioInput",
  "VoltageInput",
  "CurrentInput",
  "TemperatureSensor",
  "PressureSensor",
  "Accelerometer",
  "Gyroscope",
  "Magnetometer",
  "Spatial",
] as const);
export const phidgetEvents = Object.freeze({
  VoltageRatioInput: {
    onVoltageRatioChange: "voltageRatio",
    onSensorChange: "sensorValue",
  },
  VoltageInput: { onVoltageChange: "voltage", onSensorChange: "sensorValue" },
  CurrentInput: { onCurrentChange: "current" },
  TemperatureSensor: { onTemperatureChange: "temperature" },
  PressureSensor: { onPressureChange: "pressure" },
  Accelerometer: { onAccelerationChange: "accelerometer" },
  Gyroscope: { onAngularRateUpdate: "gyroscope" },
  Magnetometer: { onMagneticFieldChange: "magnetometer" },
  Spatial: { onSpatialData: "spatial", onAlgorithmData: "quaternion" },
} as const);
export const phidgetTriggers = Object.freeze({
  VoltageRatioInput: "voltageRatioChangeTrigger",
  VoltageInput: "voltageChangeTrigger",
  CurrentInput: "currentChangeTrigger",
  TemperatureSensor: "temperatureChangeTrigger",
  PressureSensor: "pressureChangeTrigger",
  Accelerometer: "accelerationChangeTrigger",
  Magnetometer: "magneticFieldChangeTrigger",
} as const);
export function phidgetInteger(n: number, min = 0, max = 0x7fffffff) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new PhidgetError("input");
  return n;
}
export function snapshotPhidgetConfiguration(
  kind: PhidgetKind,
  input: PhidgetConfiguration,
): PhidgetConfiguration {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (k) =>
        !["dataIntervalMs", "bridge", "sensorType", "changeTrigger"].includes(
          k,
        ),
    )
  )
    throw new PhidgetError("input");
  const c = structuredClone(input);
  phidgetInteger(c.dataIntervalMs, 1, 60000);
  if (c.bridge !== undefined) {
    if (
      !c.bridge ||
      typeof c.bridge !== "object" ||
      kind !== "VoltageRatioInput" ||
      typeof c.bridge.enabled !== "boolean" ||
      ![1, 2, 4, 8, 16, 32, 64, 128].includes(c.bridge.gain) ||
      Object.keys(c.bridge).some((k) => !["enabled", "gain"].includes(k))
    )
      throw new PhidgetError("input");
  }
  if (c.sensorType !== undefined) {
    if (!["VoltageInput", "VoltageRatioInput"].includes(kind))
      throw new PhidgetError("input");
    phidgetInteger(c.sensorType);
  }
  if (
    c.changeTrigger !== undefined &&
    (!Object.hasOwn(phidgetTriggers, kind) ||
      typeof c.changeTrigger !== "number" ||
      !Number.isFinite(c.changeTrigger) ||
      c.changeTrigger < 0)
  )
    throw new PhidgetError("input");
  return c;
}
/** Pure callback snapshot. Raw callback tuple shapes/numbers and native sensor UnitInfo remain available;no byte/protocol or clock conversion claim. */
export function snapshotPhidgetEvent(
  event: PhidgetEvent["event"],
  args: readonly unknown[],
  sequence: number,
  receivedTimeMs: number,
): PhidgetEvent {
  const num = (v: unknown) => {
    if (typeof v !== "number") throw new PhidgetError("format");
    return v;
  };
  const vector = (v: unknown, n: number) => {
    if (!Array.isArray(v) || v.length !== n) throw new PhidgetError("format");
    return v.map(num);
  };
  const stamp = (v: unknown) => {
    const t = num(v);
    if (!Number.isFinite(t)) throw new PhidgetError("format");
    return t;
  };
  let copied: unknown[];
  if (
    ["voltageRatio", "voltage", "current", "temperature", "pressure"].includes(
      event,
    )
  ) {
    if (args.length !== 1) throw new PhidgetError("format");
    copied = [num(args[0])];
  } else if (event === "sensorValue") {
    const unit = args[1] as { unit: number; name: string; symbol: string };
    if (
      args.length !== 2 ||
      !unit ||
      !Number.isInteger(unit.unit) ||
      typeof unit.name !== "string" ||
      unit.name.length > 128 ||
      typeof unit.symbol !== "string" ||
      unit.symbol.length > 64
    )
      throw new PhidgetError("format");
    copied = [
      num(args[0]),
      { unit: unit.unit, name: unit.name, symbol: unit.symbol },
    ];
  } else if (event === "spatial") {
    if (args.length !== 4) throw new PhidgetError("format");
    copied = [
      vector(args[0], 3),
      vector(args[1], 3),
      vector(args[2], 3),
      stamp(args[3]),
    ];
  } else if (
    ["accelerometer", "gyroscope", "magnetometer", "quaternion"].includes(event)
  ) {
    if (args.length !== 2) throw new PhidgetError("format");
    copied = [vector(args[0], event === "quaternion" ? 4 : 3), stamp(args[1])];
  } else throw new PhidgetError("unsupported");
  return {
    event,
    args: copied,
    sequence,
    receivedTimeMs,
  } as unknown as PhidgetEvent;
}
export function scalarEvents(
  kind: PhidgetKind,
  configuration: PhidgetConfiguration,
): readonly PhidgetScalarEvent[] {
  if (kind === "VoltageRatioInput")
    return configuration.sensorType ? ["sensorValue"] : ["voltageRatio"];
  if (kind === "VoltageInput")
    return configuration.sensorType ? ["sensorValue"] : ["voltage"];
  return kind === "CurrentInput"
    ? ["current"]
    : kind === "TemperatureSensor"
      ? ["temperature"]
      : kind === "PressureSensor"
        ? ["pressure"]
        : [];
}
