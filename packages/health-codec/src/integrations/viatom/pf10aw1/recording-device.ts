import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  prepareViatomFileAcquisition,
  type ViatomFileAcquisitionInput,
  type ViatomNativeFileAcquisition,
} from "../file-acquisition.js";
import { snapshotPf10Aw1, createViatomPf10Aw1 } from "./native.js";
import {
  openViatomPf10Aw1Recording,
  pf10Aw1RecordingPolicy,
  type ViatomPf10Aw1RecordingOptions,
  type ViatomPf10Aw1Recording,
  type ViatomPf10Aw1RecordingProfile,
  type ViatomPf10Aw1RecordingBlock,
} from "./recording.js";
import type {
  ViatomPf10Aw1DeviceOptions,
  ViatomPf10Aw1Metadata,
} from "./types.js";
type Native = Omit<ViatomPf10Aw1DeviceOptions, "source">;
export type ViatomPf10Aw1RecordingDeviceOptions =
  ViatomPf10Aw1RecordingOptions &
    ViatomFileAcquisitionInput<Native, "pf10aw1"> & {
      readonly batchRecords?: number;
    };
export type ViatomPf10Aw1RecordingAcquisition = ViatomNativeFileAcquisition<
  ViatomPf10Aw1Metadata,
  "pf10aw1"
>;
export interface ViatomPf10Aw1RecordingConnection extends ViatomPf10Aw1Recording {
  acquisition(): ViatomPf10Aw1RecordingAcquisition | null;
}
export interface ViatomPf10Aw1StoredSignal {
  readonly values: Uint8Array;
  readonly unit: "%" | "bpm";
  readonly startIndex: number;
  readonly clockBasis: "record-index";
  readonly cadence: "not-established";
  readonly validity: "not-specified";
}
type Mapping = {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly profile?: true;
};
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = { readonly source: SourceIdentity } & (
  | {
      readonly kind: "profile";
      readonly metadata: ViatomPf10Aw1RecordingProfile;
      readonly done: true;
    }
  | {
      readonly kind: "recording";
      readonly metadata: ViatomPf10Aw1RecordingProfile;
      readonly block: ViatomPf10Aw1RecordingBlock;
      readonly done: boolean;
    }
);
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomPf10Aw1RecordingConnection,
    Reading
  > & {
    select(
      r: Reading,
    ): K extends "profile"
      ? ViatomPf10Aw1RecordingProfile | undefined
      : ViatomPf10Aw1StoredSignal | undefined;
  };
};
/** Provided bytes or one owned native known-name F2/F3/F4 acquisition,then the same finite typed pair reader.
 * Native END and clean link close precede exposing data. HR/SpO2 share one finite correlated cursor.
 */
export function viatomPf10Aw1RecordingDevice<const M extends Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: ViatomPf10Aw1RecordingDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["oxygenSaturation", "heartRate", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const p = pf10Aw1RecordingPolicy(input),
    batch = viatomBound(input.batchRecords ?? 512, 1, 16384),
    a = prepareViatomFileAcquisition<Native, "pf10aw1", ViatomPf10Aw1Metadata>(
      input,
      p.maxBytes,
      (n, source) => snapshotPf10Aw1({ ...n, source }),
      (n, source, signal) => createViatomPf10Aw1({ ...n, source, signal }),
    );
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (c: ViatomPf10Aw1RecordingConnection): Promise<Reading> => {
          const metadata = c.profile();
          if (key === "profile")
            return { kind: "profile", source: a.source, metadata, done: true };
          const block = c.readBlock(batch);
          return {
            kind: "recording",
            source: a.source,
            metadata,
            block,
            done: block.done,
          };
        },
        select: (r: Reading): unknown =>
          r.kind === "profile"
            ? r.metadata
            : r.block.count
              ? {
                  values:
                    key === "oxygenSaturation"
                      ? r.block.oxygenSaturation
                      : r.block.pulseRate,
                  unit: key === "oxygenSaturation" ? "%" : "bpm",
                  startIndex: r.block.start,
                  clockBasis: "record-index",
                  cadence: "not-established",
                  validity: "not-specified",
                }
              : undefined,
      },
    ]),
  ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomPf10Aw1RecordingConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:pf10aw1-recording",
    transport: input.native ? a.source.transport : "file",
    routes,
    isDone: (r) => r.done,
    connect: async (_v, signal) => {
      const { bytes, receipt } = await a.acquire(signal),
        r = openViatomPf10Aw1Recording(bytes, p);
      return {
        ...r,
        get closed() {
          return r.closed;
        },
        acquisition: () => (receipt ? structuredClone(receipt) : null),
      };
    },
  });
}
