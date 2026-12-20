import {
  EyeLinkError,
  type EyeLinkTime,
  type EyeLinkProfile,
} from "./types.js";
export type EyeLinkGrant =
  "configuration" | "messages" | "calibration" | "files";
export const eyeLinkSampleFields = Object.freeze([
  "LEFT",
  "RIGHT",
  "GAZE",
  "HREF",
  "PUPIL",
  "AREA",
  "GAZERES",
  "STATUS",
  "INPUT",
  "BUTTON",
  "HTARGET",
] as const);
export const eyeLinkEventFields = Object.freeze([
  "LEFT",
  "RIGHT",
  "FIXATION",
  "FIXUPDATE",
  "SACCADE",
  "BLINK",
  "MESSAGE",
  "BUTTON",
  "INPUT",
] as const);
export const eyeLinkEventDataFields = Object.freeze([
  "GAZE",
  "GAZERES",
  "HREF",
  "AREA",
  "VELOCITY",
  "STATUS",
] as const);
export interface EyeLinkConfiguration {
  /** Inclusive display pixel bounds [left,top,right,bottom],not width/height. */
  readonly screenPixelCoords?: readonly [number, number, number, number];
  readonly linkSampleData?: readonly (typeof eyeLinkSampleFields)[number][];
  readonly linkEventFilter?: readonly (typeof eyeLinkEventFields)[number][];
  readonly linkEventData?: readonly (typeof eyeLinkEventDataFields)[number][];
  /** Native arbitrary pupil diameter when true,area when false. Never a mm conversion. */
  readonly pupilDiameter?: boolean;
  /** Tracker/model/firmware must support the selected native calibration mode. */
  readonly calibrationType?: "H3" | "HV3" | "HV5" | "HV9" | "HV13";
}
export interface EyeLinkStatus {
  readonly recordingActive: boolean;
  readonly modeFlags: number;
  readonly trackerTime: EyeLinkTime;
  readonly trackerVersionCode: number;
  /** Native [eye,samples/sec,CR mode,file filter,link filter];null until a sample/eye event was read. No inferred mode. */
  readonly modeData: readonly [number, number, number, number, number] | null;
  readonly calibration: EyeLinkCalibrationResult;
}
export interface EyeLinkCalibrationResult {
  /** Original SDK calibration/validation/drift result (including NO_REPLY/abort/failure);not a boolean success score. */
  readonly result: number;
  readonly message: string;
}
export interface EyeLinkTransferResult {
  readonly remoteName: string;
  /** Exact host-pinned destination;the private staging file is atomically linked without replacement. */
  readonly localPath: string;
  readonly bytes: number;
  readonly nativeBytes: number;
  readonly sha256: string;
}
export interface EyeLinkControlResults {
  status: EyeLinkStatus;
  configure: {
    readonly commands: readonly {
      readonly command: string;
      readonly result: number;
    }[];
    readonly pupilUnit: EyeLinkProfile["pupilUnit"];
  };
  message: { readonly result: number };
  startRecording: { readonly result: 0 };
  stopRecording: null;
  calibrate: EyeLinkCalibrationResult;
  driftCorrect: {
    readonly result: number;
    readonly calibration: EyeLinkCalibrationResult;
  };
  openDataFile: { readonly result: 0 };
  closeDataFile: { readonly result: 0 };
  transferDataFile: EyeLinkTransferResult;
}
export type EyeLinkControl = keyof EyeLinkControlResults;
const fail = (): never => {
  throw new EyeLinkError("input");
};
export function eyeLinkControlObject(
  v: unknown,
  allowed: readonly string[],
  required = allowed,
): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    return fail();
  const out: Record<string, unknown> = {};
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (
      typeof k !== "string" ||
      !allowed.includes(k) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      return fail();
    out[k] = d.value;
  }
  if (required.some((k) => !Object.hasOwn(out, k))) return fail();
  return out;
}
function array(v: unknown, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    return fail();
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) return fail();
    return d.value;
  });
}
function selection(v: unknown, allowed: readonly string[]) {
  const list = array(v, allowed.length);
  if (
    !list.length ||
    new Set(list).size !== list.length ||
    list.some((v) => typeof v !== "string" || !allowed.includes(v))
  )
    return fail();
  return list as string[];
}
export function eyeLinkGrants(value: unknown): readonly EyeLinkGrant[] {
  const list = array(value, 4);
  if (
    new Set(list).size !== list.length ||
    list.some(
      (v) =>
        !["configuration", "messages", "calibration", "files"].includes(
          v as string,
        ),
    )
  )
    return fail();
  return Object.freeze(list as EyeLinkGrant[]);
}
/** Finite SDK command builder;never accepts raw command strings,extra keys or executable properties. */
export function eyeLinkConfiguration(value: unknown) {
  const o = eyeLinkControlObject(
    value,
    [
      "screenPixelCoords",
      "linkSampleData",
      "linkEventFilter",
      "linkEventData",
      "pupilDiameter",
      "calibrationType",
    ],
    [],
  );
  if (!Object.keys(o).length) return fail();
  const commands: string[] = [];
  if (o.screenPixelCoords !== undefined) {
    const a = array(o.screenPixelCoords, 4);
    if (
      a.length !== 4 ||
      a.some(
        (v) => !Number.isSafeInteger(v) || Math.abs(v as number) > 32767,
      ) ||
      (a[0] as number) >= (a[2] as number) ||
      (a[1] as number) >= (a[3] as number)
    )
      return fail();
    commands.push("screen_pixel_coords = " + a.join(" "));
  }
  for (const [k, command, allowed] of [
    ["linkSampleData", "link_sample_data", eyeLinkSampleFields],
    ["linkEventFilter", "link_event_filter", eyeLinkEventFields],
    ["linkEventData", "link_event_data", eyeLinkEventDataFields],
  ] as const)
    if (o[k] !== undefined)
      commands.push(command + " = " + selection(o[k], allowed).join(","));
  if (o.pupilDiameter !== undefined) {
    if (typeof o.pupilDiameter !== "boolean") return fail();
    commands.push("pupil_size_diameter = " + (o.pupilDiameter ? "YES" : "NO"));
  }
  if (o.calibrationType !== undefined) {
    if (
      !["H3", "HV3", "HV5", "HV9", "HV13"].includes(o.calibrationType as string)
    )
      return fail();
    commands.push("calibration_type = " + o.calibrationType);
  }
  return Object.freeze(commands);
}
/** Admits typed SDK control results without converting native status/error/clock meanings. */
export function snapshotEyeLinkControl<M extends EyeLinkControl>(
  method: M,
  value: unknown,
): EyeLinkControlResults[M] {
  try {
    const int = (v: unknown) => {
      if (!Number.isSafeInteger(v)) return fail();
      return v as number;
    };
    const text = (v: unknown, max = 4096) => {
      if (typeof v !== "string" || v.length > max) return fail();
      return v;
    };
    const cal = (v: unknown): EyeLinkCalibrationResult => {
      const o = eyeLinkControlObject(v, ["result", "message"]);
      return { result: int(o.result), message: text(o.message) };
    };
    let out: unknown;
    if (method === "stopRecording") {
      if (value !== null) return fail();
      out = null;
    } else if (method === "message") {
      const o = eyeLinkControlObject(value, ["result"]);
      out = { result: int(o.result) };
    } else if (
      ["startRecording", "openDataFile", "closeDataFile"].includes(method)
    ) {
      const o = eyeLinkControlObject(value, ["result"]);
      if (o.result !== 0) return fail();
      out = { result: 0 };
    } else if (method === "calibrate") out = cal(value);
    else if (method === "driftCorrect") {
      const o = eyeLinkControlObject(value, ["result", "calibration"]);
      out = { result: int(o.result), calibration: cal(o.calibration) };
    } else if (method === "status") {
      const o = eyeLinkControlObject(value, [
        "recordingActive",
        "modeFlags",
        "trackerTime",
        "trackerVersionCode",
        "modeData",
        "calibration",
      ]);
      if (
        typeof o.recordingActive !== "boolean" ||
        !(
          Number.isSafeInteger(o.trackerTime) ||
          typeof o.trackerTime === "bigint"
        )
      )
        return fail();
      const mode = o.modeData === null ? null : array(o.modeData, 5).map(int);
      if (mode !== null && mode.length !== 5) return fail();
      out = {
        recordingActive: o.recordingActive,
        modeFlags: int(o.modeFlags),
        trackerTime: o.trackerTime,
        trackerVersionCode: int(o.trackerVersionCode),
        modeData: mode,
        calibration: cal(o.calibration),
      };
    } else if (method === "configure") {
      const o = eyeLinkControlObject(value, ["commands", "pupilUnit"]);
      if (
        !["unknown", "area-arbitrary", "diameter-arbitrary"].includes(
          o.pupilUnit as string,
        )
      )
        return fail();
      out = {
        pupilUnit: o.pupilUnit,
        commands: array(o.commands, 6).map((v) => {
          const c = eyeLinkControlObject(v, ["command", "result"]);
          return { command: text(c.command, 1024), result: int(c.result) };
        }),
      };
    } else {
      const o = eyeLinkControlObject(value, [
        "remoteName",
        "localPath",
        "bytes",
        "nativeBytes",
        "sha256",
      ]);
      if (
        typeof o.sha256 !== "string" ||
        !/^[a-f0-9]{64}$/.test(o.sha256) ||
        int(o.bytes) < 0 ||
        o.bytes !== o.nativeBytes
      )
        return fail();
      out = {
        remoteName: text(o.remoteName, 12),
        localPath: text(o.localPath, 4096),
        bytes: o.bytes,
        nativeBytes: int(o.nativeBytes),
        sha256: o.sha256,
      };
    }
    return out as EyeLinkControlResults[M];
  } catch {
    throw new EyeLinkError("format");
  }
}
