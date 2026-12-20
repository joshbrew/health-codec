import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotPc300, createViatomPc300 } from "./native.js";
import type {
  ViatomPc300DeviceOptions,
  ViatomPc300Model,
  ViatomPc300Connection,
  ViatomPc300Reading,
  ViatomPc300Metadata,
  ViatomPc300Oxygen,
  ViatomPc300Ppg,
  ViatomPc300Ecg,
  ViatomPc300EcgResult,
  ViatomPc300Glucose,
  ViatomPc300Temperature,
  ViatomPc300BpResult,
  ViatomPc300BpError,
  ViatomPc300BpProgress,
} from "./types.js";
export interface ViatomPc300Mapping {
  readonly ecg?: true;
  readonly glucose?: true;
  readonly temperature?: true;
  readonly bloodPressure?: true;
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly events?: true;
  readonly profile?: true;
}
export type ViatomPc300BloodPressure =
  ViatomPc300BpResult | ViatomPc300BpError | ViatomPc300BpProgress;
export interface ViatomPc300HeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly origin: "oxygen" | "blood-pressure" | "ecg";
  readonly native:
    ViatomPc300Oxygen | ViatomPc300BpResult | ViatomPc300EcgResult;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1 | null;
}
export interface ViatomPc300OxygenSignal {
  readonly values: Uint8Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: "%";
  readonly parameters: ViatomPc300Oxygen;
  readonly clockBasis: "host-receipt";
}
export interface ViatomPc300PpgSignal extends ViatomPc300Ppg {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Reading<Model extends ViatomPc300Model> =
  | ViatomPc300Reading
  | {
      readonly kind: "pc300-profile";
      readonly source: ViatomPc300DeviceOptions["source"];
      readonly profile: ViatomPc300Metadata<Model>;
    };
export interface ViatomPc300EcgSignal extends ViatomPc300Ecg {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Data<K, Model extends ViatomPc300Model> = K extends "ecg"
  ? ViatomPc300EcgSignal
  : K extends "glucose"
    ? ViatomPc300Glucose
    : K extends "temperature"
      ? ViatomPc300Temperature
      : K extends "bloodPressure"
        ? ViatomPc300BloodPressure
        : K extends "oxygenSaturation"
          ? ViatomPc300OxygenSignal
          : K extends "heartRate"
            ? ViatomPc300HeartRate
            : K extends "ppg"
              ? ViatomPc300PpgSignal
              : K extends "events"
                ? HealthEventBatch<ViatomPc300Reading>
                : ViatomPc300Metadata<Model>;
type Routes<M, Model extends ViatomPc300Model> = {
  readonly [K in keyof M]: PullRoute<
    ViatomPc300Connection<Model>,
    Reading<Model>
  > & {
    select(r: Reading<Model>): Data<K, Model> | undefined;
  };
};
/** Selected familiar getters over one native FIFO. BP result/error/progress are typed variants;ECG/glucose/temperature retain their specific native projections and validity flags. */
export function viatomPc300Device<
  const M extends ViatomPc300Mapping,
  const Model extends ViatomPc300Model,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPc300Mapping>, never>,
  input: ViatomPc300DeviceOptions<Model>,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "ecg",
          "glucose",
          "temperature",
          "bloodPressure",
          "oxygenSaturation",
          "heartRate",
          "ppg",
          "events",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotPc300(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (
            c: ViatomPc300Connection<Model>,
          ): Promise<Reading<Model> | null> =>
            key === "profile"
              ? {
                  kind: "pc300-profile",
                  source: o.source,
                  profile: c.metadata(),
                }
              : c.read(),
          select: (r: Reading<Model>): unknown => {
            if (r.kind === "pc300-profile") return r.profile;
            const d = r.data;
            if (key === "ecg")
              return d.kind === "ecg"
                ? {
                    ...d,
                    startIndex: r.ecgStartIndex!,
                    clockBasis: "host-retained-sample-index",
                    continuity: "not-established",
                  }
                : undefined;
            if (key === "glucose") return d.kind === "glucose" ? d : undefined;
            if (key === "temperature")
              return d.kind === "temperature" ? d : undefined;
            if (key === "bloodPressure")
              return d.kind === "blood-pressure" ||
                d.kind === "blood-pressure-error" ||
                d.kind === "blood-pressure-progress"
                ? d
                : undefined;
            if (key === "oxygenSaturation")
              return d.kind === "oxygen"
                ? {
                    values: Uint8Array.of(d.spo2),
                    invalid: Uint8Array.of(+d.spo2Invalid),
                    outsideDocumentedRange: Uint8Array.of(
                      +d.spo2OutsideDocumentedRange,
                    ),
                    unit: "%",
                    parameters: d,
                    clockBasis: "host-receipt",
                  }
                : undefined;
            if (key === "heartRate" && d.kind === "ecg-result")
              return {
                values: Uint16Array.of(d.heartRate),
                unit: "bpm",
                origin: "ecg",
                native: d,
                clockBasis: "host-receipt",
                documentedNominalRateHz: null,
              };
            if (key === "heartRate")
              return d.kind === "oxygen" || d.kind === "blood-pressure"
                ? {
                    values: Uint16Array.of(d.pulseRate),
                    unit: "bpm",
                    origin: d.kind === "oxygen" ? "oxygen" : "blood-pressure",
                    native: d,
                    clockBasis: "host-receipt",
                    documentedNominalRateHz: d.kind === "oxygen" ? 1 : null,
                  }
                : undefined;
            if (key === "ppg")
              return d.kind === "ppg"
                ? {
                    ...d,
                    startIndex: r.ppgStartIndex!,
                    clockBasis: "host-retained-sample-index",
                    continuity: "not-established",
                  }
                : undefined;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/pc300-message",
                        value: r.frame.command,
                      },
                      channel: d.kind,
                    },
                  ],
                },
                raw: [r],
              };
          },
        },
      ]),
    ) as Routes<M, Model>;
  return pullDevice<
    Record<string, never>,
    ViatomPc300Connection<Model>,
    Reading<Model>,
    Routes<M, Model>
  >({
    id: "viatom:pc300",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomPc300({ ...o, signal }),
  });
}
