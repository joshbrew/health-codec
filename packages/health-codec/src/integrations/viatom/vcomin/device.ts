import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomVcomin, snapshotVcomin } from "./native.js";
import type {
  ViatomVcominConnection,
  ViatomVcominDeviceOptions,
  ViatomVcominReading,
  ViatomVcominData,
  ViatomVcominMetadata,
} from "./types.js";
export interface ViatomVcominMapping {
  readonly heartRate?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomVcominHeartRate {
  /** SDK publishes byte4 only;hr1Raw stays in parameters/raw,not combined or promoted to another subject/sample. */ readonly values: Uint8Array;
  readonly sourceField: "hr2Raw";
  readonly unit: "native-hr-byte";
  readonly parameters: ViatomVcominData;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: null;
}
type Reading =
  | ViatomVcominReading
  | { readonly kind: "vcomin-profile"; readonly profile: ViatomVcominMetadata };
type Data<K> = K extends "heartRate"
  ? ViatomVcominHeartRate
  : K extends "events"
    ? HealthEventBatch<ViatomVcominReading>
    : ViatomVcominMetadata;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomVcominConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar passive HR/events/profile;native .api.connection() retains both raw source HR bytes. */
export function viatomVcominDevice<const M extends ViatomVcominMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomVcominMapping>, never>,
  input: ViatomVcominDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["heartRate", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotVcomin(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomVcominConnection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "vcomin-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "vcomin-profile") return r.profile;
            if (key === "heartRate")
              return {
                values: Uint8Array.of(r.data.hr2Raw),
                sourceField: "hr2Raw",
                unit: "native-hr-byte",
                parameters: r.data,
                clockBasis: "host-receipt",
                documentedNominalRateHz: null,
              };
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/vcomin-report",
                        value: r.data.command,
                      },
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
    ViatomVcominConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:vcomin",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomVcomin({ ...o, signal }),
  });
}
