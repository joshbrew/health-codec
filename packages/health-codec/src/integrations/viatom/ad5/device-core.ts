import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createAd5Session, snapshotAd5Session } from "./session.js";
import type {
  ViatomAd5Connection,
  ViatomAd5Data,
  ViatomAd5SessionOptions,
  ViatomAd5SessionProfile,
  ViatomAd5ProfileMetadata,
  ViatomAd5Reading,
} from "./types.js";
export interface ViatomAd5Mapping {
  readonly heartRate?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomAd5HeartRate {
  /** Two correlated channel bytes,not two time samples. No interpolation/filtering/channel-role guess. */
  readonly values: Uint8Array;
  readonly channels: readonly ["hr1", "hr2"];
  readonly unit: "native-hr-byte";
  readonly parameters: ViatomAd5Data;
  readonly clockBasis: "host-receipt";
  readonly continuity: "not-established";
}
type Reading<P extends ViatomAd5SessionProfile> =
  | ViatomAd5Reading
  | {
      readonly kind: "ad5-profile";
      readonly profile: ViatomAd5ProfileMetadata<P>;
    };
type Data<K, P extends ViatomAd5SessionProfile> = K extends "heartRate"
  ? ViatomAd5HeartRate
  : K extends "events"
    ? HealthEventBatch<ViatomAd5Reading>
    : ViatomAd5ProfileMetadata<P>;
type Routes<M, P extends ViatomAd5SessionProfile> = {
  readonly [K in keyof M]: PullRoute<
    ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>,
    Reading<P>
  > & {
    select(r: Reading<P>): Data<K, P> | undefined;
  };
};
/** Named return contract keeps the selected profile parameter in public wrapper declarations. */
export type ViatomAd5DeviceDefinition<
  M extends ViatomAd5Mapping,
  P extends ViatomAd5SessionProfile,
> = PullDeviceDefinition<
  Record<string, never>,
  ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>,
  Reading<P>,
  Routes<M, P>
>;
/** Familiar HR/events/profile over one cursor. Native .api.connection() provides full reports and deliberate stream controls. */
export function createAd5Device<
  const M extends ViatomAd5Mapping,
  const P extends ViatomAd5SessionProfile,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomAd5Mapping>, never>,
  input: Omit<ViatomAd5SessionOptions, "signal"> & {
    readonly profile: P["profile"];
  },
  policy: P,
): ViatomAd5DeviceDefinition<M, P> {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["heartRate", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotAd5Session(input, policy.profile),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (
            c: ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>,
          ): Promise<Reading<P> | null> =>
            key === "profile"
              ? { kind: "ad5-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading<P>): unknown => {
            if (r.kind === "ad5-profile") return r.profile;
            if (key === "heartRate")
              return {
                values: Uint8Array.of(r.data.hr1, r.data.hr2),
                channels: ["hr1", "hr2"],
                unit: "native-hr-byte",
                parameters: r.data,
                clockBasis: "host-receipt",
                continuity: "not-established",
              };
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/ad5-report",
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
    ) as Routes<M, P>;
  return pullDevice<
    Record<string, never>,
    ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>,
    Reading<P>,
    Routes<M, P>
  >({
    id: policy.deviceId,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createAd5Session({ ...o, signal }, policy),
  });
}
