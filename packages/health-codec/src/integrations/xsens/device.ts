import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { connectMvn } from "./client.js";
import {
  MvnError,
  mvnMetrics,
  type MvnMetric,
  type MvnOptions,
  type MvnReading,
  type MvnConnection,
  type MvnVector3,
  type MvnDataMap,
} from "./types.js";
export interface MvnMotion {
  readonly segmentId: number;
  readonly values: MvnVector3;
  readonly finite: boolean;
  /** Selected native values;old PDF/new manual disagree on units. No implicit SI/radian calibration. */
  readonly unit: "native-unspecified";
  readonly frame: "segment-global" | "sensor-local";
}
export interface MvnMotionBatch {
  readonly readings: readonly MvnMotion[];
  readonly clock: MvnReading["clock"];
  readonly clockId: string;
  readonly timeCodeMs: number;
  readonly sampleCounter: number;
  readonly fragmentIndex: number;
  readonly lastFragment: boolean;
  readonly completeness: "datagram-only";
}
type Activity = MvnDataMap[Exclude<keyof MvnDataMap, "12" | "13" | "25">];
type Profile = MvnDataMap["12" | "13"];
export type MvnMetricData<M extends MvnMetric> = M extends "activity"
  ? Activity
  : M extends "profile"
    ? Profile
    : M extends "events"
      ? HealthEventBatch<MvnReading>
      : MvnMotionBatch;
export type MvnRoutes<M extends readonly MvnMetric[]> = {
  readonly [K in M[number]]: {
    read(c: MvnConnection): Promise<MvnReading>;
    select(r: MvnReading, c: MvnConnection): MvnMetricData<K> | undefined;
  };
};
/** Familiar selected getters over one passive MVN feed. activity exposes the complete typed native pose/kinematics fragment;profile retains native metadata/scaling subsets.
 * .api.connection().read() exposes all characters/unknown types. Getters share one exclusive cursor;no unseen frame assembly or cross-kind synchronization.
 */
export function mvnDevice<
  const M extends readonly MvnMetric[] = typeof mvnMetrics,
>(
  input: Omit<MvnOptions, "signal"> & { readonly metrics?: M },
): PullDeviceDefinition<
  Record<string, never>,
  MvnConnection,
  MvnReading,
  MvnRoutes<M>
> {
  const o = { ...input, source: { ...input.source } },
    metrics = Array.from(input.metrics ?? mvnMetrics),
    routes: Record<string, unknown> = {};
  if (
    !metrics.length ||
    metrics.length > mvnMetrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => !mvnMetrics.includes(m))
  )
    throw new MvnError("input");
  for (const metric of metrics)
    routes[metric] = {
      read: (c: MvnConnection) => c.read(),
      select: (r: MvnReading, c: MvnConnection) => {
        if (r.packet.header.characterId !== c.characterId) return;
        const data = r.packet.data;
        if (metric === "activity")
          return ["metadata", "scale", "time-code", "unknown"].includes(
            data.kind,
          )
            ? undefined
            : data;
        if (metric === "profile")
          return data.kind === "metadata" || data.kind === "scale"
            ? data
            : undefined;
        if (metric === "events") {
          if (data.kind !== "time-code") return;
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: r.packet.header.timeCodeMs,
                    unit: "ms",
                    clockId: r.clockId,
                  },
                  code: { system: "Xsens-MVN-time-code", value: data.text },
                },
              ],
            },
            raw: [r],
            done: false,
          } satisfies HealthEventBatch<MvnReading>;
        }
        let readings: MvnMotion[];
        if (data.kind === "trackers")
          readings = data.trackers.map((t) => {
            const values =
              metric === "accelerometer"
                ? t.acceleration
                : metric === "gyroscope"
                  ? t.angularVelocity
                  : t.magneticField;
            return {
              segmentId: t.segmentId,
              values,
              finite: values.every(Number.isFinite),
              unit: "native-unspecified",
              frame: "sensor-local",
            };
          });
        else if (metric === "accelerometer" && data.kind === "linear")
          readings = data.segments.map((t) => ({
            segmentId: t.segmentId,
            values: t.acceleration,
            finite: t.acceleration.every(Number.isFinite),
            unit: "native-unspecified",
            frame: "segment-global",
          }));
        else if (metric === "gyroscope" && data.kind === "angular")
          readings = data.segments.map((t) => ({
            segmentId: t.segmentId,
            values: t.angularVelocity,
            finite: t.angularVelocity.every(Number.isFinite),
            unit: "native-unspecified",
            frame: "segment-global",
          }));
        else return;
        return {
          readings: Object.freeze(readings.map((r) => Object.freeze(r))),
          clock: r.clock,
          clockId: r.clockId,
          timeCodeMs: r.packet.header.timeCodeMs,
          sampleCounter: r.packet.header.sampleCounter,
          fragmentIndex: r.packet.header.fragmentIndex,
          lastFragment: r.packet.header.lastFragment,
          completeness: r.completeness,
        } satisfies MvnMotionBatch;
      },
    };
  return pullDevice({
    id: "xsens:mvn-network",
    transport: "mvn-datagrams",
    routes: routes as MvnRoutes<M>,
    connect(setup: Record<string, never>, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new MvnError("ownership");
      return connectMvn({ ...o, signal });
    },
  });
}
