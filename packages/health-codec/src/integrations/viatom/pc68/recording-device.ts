import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { createSource, type SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import {
  createViatomPc68,
  snapshotPc68,
  pc68TransferPolicy,
} from "./native.js";
import {
  openViatomPc68Recording,
  type ViatomPc68Recording,
  type ViatomPc68RecordingProfile,
  type ViatomPc68RecordingBlock,
} from "./recording.js";
import type {
  ViatomPc68DeviceOptions,
  ViatomPc68FileDownload,
  ViatomPc68Metadata,
  ViatomPc68Close,
  ViatomPc68TransferOptions,
} from "./types.js";
export type ViatomPc68RecordingDeviceOptions = {
  readonly batchRecords?: number;
  readonly maxBytes?: number;
} & (
  | {
      readonly bytes: Uint8Array;
      readonly source: SourceIdentity;
      readonly native?: never;
      readonly requestedIndex?: number;
    }
  | {
      readonly bytes?: never;
      readonly source?: never;
      readonly native: ViatomPc68DeviceOptions & {
        readonly fileIndex: number;
        readonly download?: Omit<ViatomPc68TransferOptions, "signal">;
      };
    }
);
export interface ViatomPc68RecordingAcquisition {
  readonly metadata: ViatomPc68Metadata;
  readonly download: ViatomPc68FileDownload;
  readonly close: ViatomPc68Close;
}
export interface ViatomPc68RecordingConnection extends ViatomPc68Recording {
  acquisition(): ViatomPc68RecordingAcquisition | null;
}
export interface ViatomPc68StoredSignal {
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
type Reading =
  | {
      readonly kind: "profile";
      readonly metadata: ViatomPc68RecordingProfile;
      readonly done: true;
    }
  | {
      readonly kind: "recording";
      readonly metadata: ViatomPc68RecordingProfile;
      readonly block: ViatomPc68RecordingBlock;
      readonly done: boolean;
    };
type Data<K> = K extends "profile"
  ? ViatomPc68RecordingProfile
  : ViatomPc68StoredSignal;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomPc68RecordingConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Compact finite pipeline:owned native transfer,exact declared bytes,clean link close,then selected stored SpO2/pulse getters.
 * Manual byte files use the same canonical pair reader. The stored cursor is shared;no inferred cadence or UTC.
 */
export function viatomPc68RecordingDevice<const M extends Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: ViatomPc68RecordingDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["oxygenSaturation", "heartRate", "profile"].includes(k) || v !== true,
    ) ||
    !input ||
    (input.native !== undefined
      ? !!input.bytes || input.source !== undefined
      : !(input.bytes instanceof Uint8Array))
  )
    throw new ViatomError("input");
  const max = viatomBound(input.maxBytes ?? 4194304, 1, 67108864),
    batch = viatomBound(input.batchRecords ?? 512, 1, 16384),
    native = input.native ? snapshotPc68(input.native) : null,
    source = native ? native.source : createSource({ ...input.source! }),
    selectedIndex = input.native
      ? viatomBound(input.native.fileIndex, 0, 65534)
      : input.requestedIndex,
    policy = input.native
      ? pc68TransferPolicy(input.native.download)
      : undefined,
    bytes = input.bytes ? viatomBytes(input.bytes, 0, max) : undefined;
  if (selectedIndex !== undefined) viatomBound(selectedIndex, 0, 65534);
  if (bytes && bytes.length % 2) throw new ViatomError("format");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (c: ViatomPc68RecordingConnection): Promise<Reading> => {
          const metadata = c.profile();
          if (key === "profile")
            return { kind: "profile", metadata, done: true };
          const block = c.readBlock(batch);
          return { kind: "recording", metadata, block, done: block.done };
        },
        select: (r: Reading): unknown => {
          if (r.kind === "profile") return r.metadata;
          if (!r.block.count) return;
          return {
            values:
              key === "oxygenSaturation"
                ? r.block.oxygenSaturation
                : r.block.pulseRate,
            unit: key === "oxygenSaturation" ? "%" : "bpm",
            startIndex: r.block.start,
            clockBasis: "record-index",
            cadence: "not-established",
            validity: "not-specified",
          };
        },
      },
    ]),
  ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomPc68RecordingConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:pc68-recording",
    transport: native ? source.transport : "file",
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      let body = bytes,
        receipt: ViatomPc68RecordingAcquisition | null = null;
      if (native) {
        const c = createViatomPc68({ ...native, signal });
        let download: ViatomPc68FileDownload | undefined,
          metadata: ViatomPc68Metadata | undefined,
          failed = false,
          error: unknown;
        try {
          await c.ready;
          download = await c.readFile(selectedIndex!, {
            ...policy,
            maxBytes: Math.min(policy!.maxBytes, max),
            signal,
          });
          metadata = c.metadata();
        } catch (e) {
          failed = true;
          error = e;
        }
        const close = await c.close();
        if (failed) throw error;
        if (signal.aborted) throw new ViatomError("aborted");
        if (close.forced || !close.linkClosed)
          throw new ViatomError("transport");
        body = download!.bytes;
        receipt = { metadata: metadata!, download: download!, close };
      }
      if (signal.aborted) throw new ViatomError("aborted");
      const reader = openViatomPc68Recording(body!, {
        source,
        requestedIndex: selectedIndex,
        maxBytes: max,
      });
      return {
        ...reader,
        get closed() {
          return reader.closed;
        },
        acquisition: () => (receipt ? structuredClone(receipt) : null),
      };
    },
  });
}
