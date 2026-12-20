import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotPc100, createViatomPc100 } from "./native.js";
import type {
  ViatomPc100DeviceOptions,
  ViatomPc100Connection,
  ViatomPc100Reading,
  ViatomPc100Metadata,
  ViatomPc100Oxygen,
  ViatomPc100Wave,
  ViatomPc100BpResult,
  ViatomPc100BpError,
  ViatomPc100BpProgress,
} from "./types.js";
export interface ViatomPc100Mapping {
  readonly bloodPressure?: true;
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly events?: true;
  readonly profile?: true;
}
export type ViatomPc100BloodPressure =
  ViatomPc100BpResult | ViatomPc100BpError | ViatomPc100BpProgress;
export interface ViatomPc100HeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly origin: "oxygen" | "blood-pressure";
  readonly native: ViatomPc100Oxygen | ViatomPc100BpResult;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1 | null;
}
export interface ViatomPc100OxygenSignal {
  readonly values: Uint8Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: "%";
  readonly parameters: ViatomPc100Oxygen;
  readonly clockBasis: "host-receipt";
}
export interface ViatomPc100Ppg extends ViatomPc100Wave {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Reading =
  | ViatomPc100Reading
  | {
      readonly kind: "pc100-profile";
      readonly source: ViatomPc100DeviceOptions["source"];
      readonly profile: ViatomPc100Metadata;
    };
type Data<K> = K extends "bloodPressure"
  ? ViatomPc100BloodPressure
  : K extends "oxygenSaturation"
    ? ViatomPc100OxygenSignal
    : K extends "heartRate"
      ? ViatomPc100HeartRate
      : K extends "ppg"
        ? ViatomPc100Ppg
        : K extends "events"
          ? HealthEventBatch<ViatomPc100Reading>
          : ViatomPc100Metadata;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomPc100Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Selected familiar getters over one native FIFO. BP result/error/progress are typed variants;auxiliary uncalibrated modules remain native/events. */
export function viatomPc100Device<const M extends ViatomPc100Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPc100Mapping>, never>,
  input: ViatomPc100DeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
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
  const o = snapshotPc100(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomPc100Connection): Promise<Reading | null> =>
            key === "profile"
              ? {
                  kind: "pc100-profile",
                  source: o.source,
                  profile: c.metadata(),
                }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "pc100-profile") return r.profile;
            const d = r.data;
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
              return d.kind === "wave"
                ? {
                    ...d,
                    startIndex: r.waveStartIndex!,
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
                        system: "viatom/pc100-message",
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
    ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomPc100Connection,
    Reading,
    Routes<M>
  >({
    id: "viatom:pc100",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomPc100({ ...o, signal }),
  });
}
