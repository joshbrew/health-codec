import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import { connectGazepoint } from "./client.js";
import { gazepointEvents } from "./events.js";
import type { HealthEvent } from "../../api/types.js";
import {
  GazepointError,
  type GazepointBatch,
  type GazepointConnection,
  type GazepointOptions,
  type GazepointRecord,
  type GazepointStreamField,
  gazepointStreamFields,
} from "./types.js";
export const gazepointGazeKeys = [
  "FPOGX",
  "FPOGY",
  "FPOGS",
  "FPOGD",
  "FPOGID",
  "FPOGV",
  "LPOGX",
  "LPOGY",
  "LPOGV",
  "RPOGX",
  "RPOGY",
  "RPOGV",
  "BPOGX",
  "BPOGY",
  "BPOGV",
  "APOGX",
  "APOGY",
  "APOGV",
] as const;
export const gazepointPupilKeys = [
  "LPCX",
  "LPCY",
  "LPD",
  "LPS",
  "LPV",
  "RPCX",
  "RPCY",
  "RPD",
  "RPS",
  "RPV",
  "LEYEX",
  "LEYEY",
  "LEYEZ",
  "LPUPILD",
  "LPUPILV",
  "REYEX",
  "REYEY",
  "REYEZ",
  "RPUPILD",
  "RPUPILV",
  "LPMM",
  "LPMMV",
  "RPMM",
  "RPMMV",
] as const;
export type GazepointMetric = "gaze" | "pupil" | "events" | "heartRate" | "eda";
/** Host-selected extra native fields. These are not enabled unless explicitly requested. */
export interface GazepointDeviceOptions extends Omit<
  GazepointOptions,
  "signal"
> {
  readonly fields?: readonly GazepointStreamField[];
}
export interface GazepointDataMap {
  /** Native keys and flags. POG positions=screen fractions; FPOGS/FPOGD=seconds. No filtering/clamping. */ gaze: Pick<
    GazepointRecord,
    (typeof gazepointGazeKeys)[number]
  >;
  /** Native keys: LPD/RPD=pixels; LPUPILD/RPUPILD and eye XYZ=meters; center coordinates=camera fractions; scale=unitless. */ pupil: Pick<
    GazepointRecord,
    (typeof gazepointPupilKeys)[number]
  >;
  /** Canonical application events; complete source calibration/USER details stay in raw.message. */ events: readonly HealthEvent[];
  /** Native integer HR bpm, HRV validity, and optional explicitly enabled unitless HRP. No variability/ECG/PPG inference. */
  heartRate: Pick<GazepointRecord, "HR" | "HRV" | "HRP">;
  /** Native skin resistance GSR in ohms and GSRV validity, not microsiemens. */
  eda: Pick<GazepointRecord, "GSR" | "GSRV">;
}
type Routes<M extends readonly GazepointMetric[]> = {
  readonly [K in M[number]]: {
    readonly read: (c: GazepointConnection) => Promise<GazepointBatch>;
    readonly select: (b: GazepointBatch) => GazepointDataMap[K] | undefined;
  };
};
/** Selected common getters; setup is host-pinned and cannot retarget device/person/port.
 * Enables requested native fields plus counter/TIME/TIME_TICK, then streaming. Does not calibrate or alter screen/cursor/window settings.
 * Each getter consumes a different next native message. For synchronized gaze+pupil, read once via .api.connection().read().
 * Select heartRate/eda for native biometrics; fields explicitly enables other supported records.
 * HRV is validity, GSR is ohms, and HRP remains a unitless native waveform. Full records stay on .api.connection().read().
 */
export function gazepointDevice<const M extends readonly GazepointMetric[]>(
  metrics: M,
  input: GazepointDeviceOptions,
): PullDeviceDefinition<
  Record<string, never>,
  GazepointConnection,
  GazepointBatch,
  Routes<M>
> {
  if (
    !Array.isArray(metrics) ||
    !metrics.length ||
    metrics.some(
      (m) => !["gaze", "pupil", "events", "heartRate", "eda"].includes(m),
    ) ||
    new Set(metrics).size !== metrics.length
  )
    throw new GazepointError("input");
  if (
    input.fields !== undefined &&
    (!Array.isArray(input.fields) ||
      input.fields.length > gazepointStreamFields.length ||
      input.fields.some((f) => !gazepointStreamFields.includes(f)))
  )
    throw new GazepointError("input");
  const extraFields = [...new Set(input.fields ?? [])];
  const o = { ...input, source: { ...input.source } },
    selected = [...metrics],
    routes: Record<string, unknown> = {};
  for (const metric of selected)
    routes[metric] = {
      read: (c: GazepointConnection) => c.read(),
      select: (b: GazepointBatch) => {
        const m = b.message;
        if (metric === "events") {
          const events = gazepointEvents(b).data.events;
          return events.length ? events : undefined;
        }
        if (m.tag !== "REC") return undefined;
        const keys =
            metric === "gaze"
              ? gazepointGazeKeys
              : metric === "pupil"
                ? gazepointPupilKeys
                : metric === "heartRate"
                  ? (["HR", "HRV", "HRP"] as const)
                  : (["GSR", "GSRV"] as const),
          entries = keys
            .filter((k) => Object.hasOwn(m.data, k))
            .map((k) => [k, m.data[k]]);
        return entries.length ? Object.fromEntries(entries) : undefined;
      },
    };
  return pullDevice({
    id: "gazepoint:open-gaze-2",
    transport: "gazepoint-tcp",
    routes: routes as Routes<M>,
    async connect(setup: Record<string, never>, signal: AbortSignal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new GazepointError("ownership");
      const c = await connectGazepoint({ ...o, signal });
      try {
        const fields: GazepointStreamField[] = ["COUNTER", "TIME", "TIME_TICK"];
        if (selected.includes("gaze"))
          fields.push("POG_FIX", "POG_LEFT", "POG_RIGHT", "POG_BEST");
        if (selected.includes("pupil"))
          fields.push("PUPIL_LEFT", "PUPIL_RIGHT", "EYE_LEFT", "EYE_RIGHT");
        if (selected.includes("events")) fields.push("USER_DATA");
        if (selected.includes("heartRate")) fields.push("HR");
        if (selected.includes("eda")) fields.push("GSR");
        fields.push(...extraFields);
        for (const field of new Set(fields))
          await c.set(`ENABLE_SEND_${field}`, { STATE: 1 });
        await c.set("ENABLE_SEND_DATA", { STATE: 1 });
        return c;
      } catch (e) {
        await c.close();
        throw e;
      }
    },
  });
}
