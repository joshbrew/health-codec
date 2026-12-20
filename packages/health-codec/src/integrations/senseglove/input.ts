import { hapticsFields } from "../../local/haptics-request.js";
import type {
  SenseGloveOutput,
  SenseGloveWaveform,
  SenseGloveModel,
  SenseGloveProfile,
  SenseGloveFrame,
  SenseGloveOpened,
  SenseGloveStop,
  SenseGloveNativeClose,
  SenseGloveOutputReceipt,
} from "./types.js";
export class SenseGloveError extends Error {
  constructor(
    readonly code:
      | "input"
      | "busy"
      | "closed"
      | "aborted"
      | "deadline"
      | "native"
      | "protocol"
      | "unsupported",
    readonly native?: unknown,
  ) {
    super("SenseGlove: " + code);
    this.name = "SenseGloveError";
  }
}
export const fields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new SenseGloveError("input"));
export function integer(v: unknown, min: number, max: number) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new SenseGloveError("input");
  return v;
}
export function number(v: unknown, min: number, max: number) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new SenseGloveError("input");
  return v;
}
export function text(v: unknown, max = 256) {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new SenseGloveError("input");
  return v;
}
export function model(v: unknown): SenseGloveModel {
  if (v !== "dk1" && v !== "nova" && v !== "nova2")
    throw new SenseGloveError("input");
  return v;
}
function inputArray(v: unknown, max: number) {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new SenseGloveError("input");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d) || !d.enumerable)
      throw new SenseGloveError("input");
    return d.value as unknown;
  });
}
function levels(v: unknown) {
  const a = inputArray(v, 5);
  if (a.length !== 5) throw new SenseGloveError("input");
  return a.map((v) => number(v, 0, 1));
}
function waveform(v: unknown): SenseGloveWaveform {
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
    "repeatAmount",
  ]);
  const time = (v: unknown) => {
    const x = number(v, 0, 1);
    if (x !== 0 && x < 0.01) throw new SenseGloveError("input");
    return x;
  };
  const out = {
    amplitude: number(r.amplitude, 0, 1),
    waveType: integer(r.waveType, 1, 6) as SenseGloveWaveform["waveType"],
    attack: time(r.attack),
    sustain: number(r.sustain, 0.01, 1),
    decay: time(r.decay),
    frequencyStart: number(r.frequencyStart, 10, 500),
    frequencyEnd: number(r.frequencyEnd, 10, 500),
    frequencySwitchTime: number(r.frequencySwitchTime, 0, 1),
    frequencySwitchFactor: number(r.frequencySwitchFactor, 1, 3),
    repeatAmount: integer(r.repeatAmount, 1, 10000),
  };
  if (
    Math.max(out.frequencyStart, out.frequencyEnd) * out.frequencySwitchFactor >
    500
  )
    throw new SenseGloveError("input");
  return Object.freeze(out);
}
export function readSenseGloveOutput(
  v: unknown,
  m: SenseGloveModel,
  maxHold: number,
): SenseGloveOutput {
  const r = fields(v, [
      "holdMs",
      "forceLevels",
      "vibrationLevels",
      "squeezeLevel",
      "waveforms",
    ]),
    holdMs = integer(r.holdMs, 1, maxHold);
  const forceLevels =
      r.forceLevels === undefined ? undefined : levels(r.forceLevels),
    vibrationLevels =
      r.vibrationLevels === undefined ? undefined : levels(r.vibrationLevels);
  if (r.squeezeLevel !== undefined && m !== "nova2")
    throw new SenseGloveError("unsupported");
  const squeezeLevel =
    r.squeezeLevel === undefined ? undefined : number(r.squeezeLevel, 0, 1);
  const waveforms =
    r.waveforms === undefined
      ? []
      : inputArray(r.waveforms, 8).map((v) => {
          const a = fields(v, ["location", "waveform"]),
            w = waveform(a.waveform);
          if (
            (w.attack + w.sustain + w.decay) * w.repeatAmount * 1000 >
            holdMs + 1e-6
          )
            throw new SenseGloveError("input");
          return Object.freeze({
            location: integer(a.location, 1, 8) as
              1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
            waveform: w,
          });
        });
  if (
    new Set(waveforms.map((w) => w.location)).size !== waveforms.length ||
    (!forceLevels &&
      !vibrationLevels &&
      squeezeLevel === undefined &&
      !waveforms.length)
  )
    throw new SenseGloveError("input");
  return Object.freeze({
    holdMs,
    ...(forceLevels ? { forceLevels: Object.freeze(forceLevels) } : {}),
    ...(vibrationLevels
      ? { vibrationLevels: Object.freeze(vibrationLevels) }
      : {}),
    ...(squeezeLevel !== undefined ? { squeezeLevel } : {}),
    ...(waveforms.length ? { waveforms: Object.freeze(waveforms) } : {}),
  });
}
/** Snapshot native DTOs without executing accessors/iterators; retain native float sentinels and extra fields. */
export function snapshot<T>(value: T): T {
  let count = 0,
    dataUnits = 0;
  const copy = (v: unknown, depth: number): unknown => {
    if (++count > 100000 || depth > 16) throw new SenseGloveError("protocol");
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
    if (
      v &&
      typeof v === "object" &&
      [Object.prototype, null].includes(Object.getPrototypeOf(v))
    ) {
      const out: Record<string, unknown> = Object.create(null);
      for (const k of Reflect.ownKeys(v)) {
        if (
          typeof k !== "string" ||
          ["__proto__", "prototype", "constructor"].includes(k)
        )
          throw new SenseGloveError("protocol");
        const d = Object.getOwnPropertyDescriptor(v, k)!;
        if (!d.enumerable || !("value" in d))
          throw new SenseGloveError("protocol");
        out[k] = copy(d.value, depth + 1);
      }
      return Object.freeze(out);
    }
    throw new SenseGloveError("protocol");
  };
  return copy(value, 0) as T;
}
const protocol = () => {
  throw new SenseGloveError("protocol");
};
function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return protocol();
  return v as Record<string, unknown>;
}
const bool = (v: unknown) => typeof v === "boolean" || protocol(),
  str = (v: unknown) => typeof v === "string" || protocol(),
  num = (v: unknown) => typeof v === "number" || protocol();
function list(v: unknown, fn: (v: unknown) => unknown) {
  if (!Array.isArray(v) || v.length > 4096) return protocol();
  for (const x of v) fn(x);
}
function vec(v: unknown, q = false) {
  const r = record(v);
  for (const k of q ? ["x", "y", "z", "w"] : ["x", "y", "z"]) num(r[k]);
}
function result(v: unknown, fn: (v: unknown) => unknown) {
  const r = record(v);
  bool(r.ok);
  if (r.ok === false) {
    if (r.value !== null) protocol();
  } else fn(r.value);
}
function checkProfile(v: unknown) {
  const r = record(v);
  if (!["dk1", "nova", "nova2"].includes(r.model as string)) protocol();
  for (const k of [
    "deviceId",
    "hardwareVersion",
    "firmwareString",
    "address",
    "sdkVersion",
    "backendVersion",
    "sgConnectVersion",
    "gloveInfoSerialized",
    "handGeometrySerialized",
  ])
    str(r[k]);
  if (r.ipcAddress !== null) protocol();
  for (const k of [
    "deviceType",
    "firmwareVersion",
    "subFirmwareVersion",
    "deviceIndex",
    "connectionType",
    "backendType",
  ])
    if (typeof r[k] !== "number" || !Number.isSafeInteger(r[k])) protocol();
  for (const k of ["isRight", "wireless", "hasBattery"]) bool(r[k]);
  if (
    r.deviceType !==
    ({ dk1: 0, nova: 2, nova2: 3 } as const)[r.model as SenseGloveModel]
  )
    protocol();
  const seen = new Set();
  list(r.waveformSupport, (v) => {
    const x = record(v);
    if (
      typeof x.location !== "number" ||
      !Number.isInteger(x.location) ||
      x.location < 1 ||
      x.location > 8 ||
      seen.has(x.location)
    )
      protocol();
    seen.add(x.location);
    bool(x.supported);
  });
  if (seen.size !== 8) protocol();
}
export function readSenseGloveProfile(v: unknown): SenseGloveProfile {
  const r = snapshot(v);
  checkProfile(r);
  return r as SenseGloveProfile;
}
export function readSenseGloveOpened(v: unknown): SenseGloveOpened {
  const r = record(snapshot(v));
  str(r.session);
  if (!r.session || r.nativeWatchdog !== true) protocol();
  checkProfile(r.profile);
  for (const k of ["maxHoldMs", "idleTimeoutMs"])
    if (
      typeof r[k] !== "number" ||
      !Number.isInteger(r[k]) ||
      r[k] < 1 ||
      r[k] > 60000
    )
      protocol();
  return r as unknown as SenseGloveOpened;
}
export function readSenseGloveFrame(v: unknown): SenseGloveFrame {
  const r = record(snapshot(v));
  if (!["dk1", "nova", "nova2"].includes(r.model as string)) protocol();
  str(r.deviceId);
  bool(r.connected);
  if (
    typeof r.hostTimeMs !== "number" ||
    !Number.isFinite(r.hostTimeMs) ||
    r.hostTimeMs < 0
  )
    protocol();
  for (const k of [
    "packetsReceivedPerSecond",
    "packetsSentPerSecond",
    "calibrationState",
  ])
    num(r[k]);
  bool(r.charging);
  str(r.calibrationInstruction);
  if (r.lastStop !== null) readSenseGloveStop(r.lastStop);
  if (
    ![null, "hold-expired", "explicit"].includes(
      r.lastStopReason as null | "hold-expired" | "explicit",
    )
  )
    protocol();
  result(r.imu, (v) => vec(v, true));
  result(r.battery, num);
  result(r.normalizedInput, (v) => list(v, num));
  result(r.glovePose, (v) => {
    if (r.model !== "dk1") protocol();
    const p = record(v);
    bool(p.isRight);
    str(p.serialized);
    for (const k of ["jointPositions", "gloveAngles"])
      list(p[k], (row) => list(row, (v) => vec(v)));
    list(p.jointRotations, (row) => list(row, (v) => vec(v, true)));
    for (const k of ["thimblePositions", "totalGloveAngles"])
      list(p[k], (v) => vec(v));
    list(p.thimbleRotations, (v) => vec(v, true));
  });
  result(r.rawSensor, (v) => {
    if (!(v instanceof Uint8Array)) protocol();
  });
  result(r.pose, (v) => {
    const p = record(v);
    bool(p.isRight);
    str(p.serialized);
    list(p.jointPositions, (row) => list(row, (v) => vec(v)));
    list(p.jointRotations, (row) => list(row, (v) => vec(v, true)));
    list(p.handAngles, (row) => list(row, (v) => vec(v)));
    list(p.normalizedFlexion, num);
  });
  result(r.sensors, (v) => {
    const s = record(v);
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
        list(s.sensorValues, (v) => vec(v));
        str(s.serialized);
      } else list(s.sensorValues, (row) => list(row, (v) => vec(v)));
    }
  });
  return r as unknown as SenseGloveFrame;
}
export function readSenseGloveStop(v: unknown): SenseGloveStop {
  const r = record(snapshot(v));
  for (const k of [
    "stopCalled",
    "sendResult",
    "connectedBefore",
    "connectedAfter",
  ])
    bool(r[k]);
  const yes =
    r.stopCalled && r.sendResult && r.connectedBefore && r.connectedAfter;
  if (r.outcome !== (yes ? "sdk-stop-dispatched" : "unconfirmed")) protocol();
  return r as unknown as SenseGloveStop;
}
export function readSenseGloveClose(v: unknown): SenseGloveNativeClose {
  const r = record(snapshot(v));
  bool(r.released);
  bool(r.possibleOutput);
  if (r.stop !== null) readSenseGloveStop(r.stop);
  if (
    r.released &&
    (r.possibleOutput ||
      (r.stop !== null && record(r.stop).outcome !== "sdk-stop-dispatched"))
  )
    protocol();
  return r as unknown as SenseGloveNativeClose;
}
export function readSenseGloveReceipt(v: unknown): SenseGloveOutputReceipt {
  const r = record(snapshot(v));
  bool(r.accepted);
  readSenseGloveStop(r.replaced);
  for (const k of [
    "forceQueued",
    "vibrationQueued",
    "squeezeQueued",
    "sendResult",
  ])
    if (r[k] !== null) bool(r[k]);
  list(r.waveforms, (v) => {
    const w = record(v);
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
      "totalEffectTime",
    ])
      num(e[k]);
    bool(e.infinite);
    bool(e.frequencyJumps);
  });
  if (r.rollback !== null) readSenseGloveStop(r.rollback);
  if (r.physicalOutput !== "unknown") protocol();
  if (
    r.accepted &&
    (record(r.replaced).outcome !== "sdk-stop-dispatched" ||
      r.rollback !== null ||
      [r.forceQueued, r.vibrationQueued, r.squeezeQueued, r.sendResult].some(
        (v) => v === false,
      ) ||
      (r.waveforms as { sent: boolean }[]).some((w) => !w.sent))
  )
    protocol();
  return r as unknown as SenseGloveOutputReceipt;
}
