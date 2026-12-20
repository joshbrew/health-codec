import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  lpBp2wAcquisition,
  type ViatomLpBp2wInput,
  type ViatomLpBp2wAcquisition,
} from "./acquisition.js";
import { lpBp2wIndexPolicy, decodeViatomLpBp2wIndex } from "./codec.js";
import type {
  ViatomLpBp2wIndexOptions,
  ViatomLpBp2wIndex,
  ViatomLpBp2wIndexRecord,
  ViatomLpBp2wBloodPressure,
  ViatomLpBp2wEcgRecord,
} from "./types.js";
type Kind = "blood-pressure" | "ecg";
type Input<K extends Kind> = ViatomLpBp2wIndexOptions<K> &
  Omit<ViatomLpBp2wInput, "native" | "bytes"> &
  (
    | { readonly bytes: Uint8Array; readonly native?: never }
    | {
        readonly bytes?: never;
        readonly native: Omit<
          NonNullable<ViatomLpBp2wInput["native"]>,
          "fileName"
        >;
      }
  ) & { readonly expectedUid: number; readonly batchRecords?: number };
export type ViatomLpBp2wIndexDeviceOptions<K extends Kind> = Input<K>;
type Mapping<K> = {
  readonly heartRate?: true;
  readonly profile?: true;
} & (K extends "blood-pressure" ? { readonly bloodPressure?: true } : {});
type Keys<M> = {
  [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
export interface ViatomLpBp2wIndexProfile<K extends Kind> {
  readonly profile: "lpbp2w-sdk139-stored";
  readonly kind: K;
  readonly version: number;
  readonly fileType: number;
  readonly header: Uint8Array;
  readonly expectedUid: number;
  readonly selectedRecords: number;
  readonly integrity: "unverified";
  readonly clockBasis: "native-seconds-unresolved";
}
export interface ViatomLpBp2wIndexConnection<K extends Kind> {
  readonly closed: boolean;
  profile(): ViatomLpBp2wIndexProfile<K>;
  readBlock(records?: number): {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomLpBp2wIndexRecord<K>[];
  };
  /** Full native multi-user index,local administrative access. Do not forward without device-user authorization. */ index(): ViatomLpBp2wIndex<K>;
  acquisition(): ViatomLpBp2wAcquisition | null;
  close(): void;
}
type Reading<K extends Kind> =
  | {
      readonly source: ViatomLpBp2wInput["source"];
      readonly metadata: ViatomLpBp2wIndexProfile<K>;
      readonly kind: "profile";
      readonly done: true;
    }
  | {
      readonly source: ViatomLpBp2wInput["source"];
      readonly metadata: ViatomLpBp2wIndexProfile<K>;
      readonly kind: "records";
      readonly block: ReturnType<ViatomLpBp2wIndexConnection<K>["readBlock"]>;
      readonly done: boolean;
    };
export interface ViatomLpBp2wIndexHeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly origin: "recording-summary";
  readonly validity: "not-specified";
  readonly clockBasis: "record-index";
}
type Data<P, K extends Kind> = P extends "profile"
  ? ViatomLpBp2wIndexProfile<K>
  : P extends "bloodPressure"
    ? { readonly records: readonly ViatomLpBp2wBloodPressure[] }
    : ViatomLpBp2wIndexHeartRate;
type Routes<M, K extends Kind> = {
  readonly [P in Keys<M>]: PullRoute<
    ViatomLpBp2wIndexConnection<K>,
    Reading<K>
  > & { select(r: Reading<K>): Data<P, K> | undefined };
};
/** Finite common BP/HR getters select ONE explicitly chosen device UID. Native indexes retain all users on .api.
 * getBloodPressure/getHeartRate consume one shared record cursor;use .raw for all fields of each returned record.
 */
export function viatomLpBp2wIndexDevice<
  const K extends Kind,
  const M extends Mapping<K>,
>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>,
  input: Input<K>,
) {
  const p = lpBp2wIndexPolicy(input),
    uid = viatomBound(input.expectedUid, 0, 0xffffffff),
    batch = viatomBound(input.batchRecords ?? 64, 1, 4096);
  if (
    !["blood-pressure", "ecg"].includes(p.kind) ||
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "heartRate",
          "profile",
          ...(p.kind === "blood-pressure" ? ["bloodPressure"] : []),
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const native = input.native;
  const a = lpBp2wAcquisition(
    native !== undefined
      ? ({
          ...input,
          native: native && {
            ...native,
            fileName: p.kind === "ecg" ? "bp2ecg.list" : "bp2nibp.list",
          },
        } as ViatomLpBp2wInput)
      : (input as ViatomLpBp2wInput),
    p.maxBytes,
  );
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (
          c: ViatomLpBp2wIndexConnection<K>,
        ): Promise<Reading<K>> => {
          const metadata = c.profile();
          if (key === "profile")
            return { source: a.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(batch);
          return {
            source: a.source,
            metadata,
            kind: "records",
            block,
            done: block.done,
          };
        },
        select: (r: Reading<K>): unknown => {
          if (r.kind === "profile") return r.metadata;
          if (!r.block.count) return;
          if (key === "bloodPressure") return { records: r.block.records };
          return {
            values: Uint16Array.from(r.block.records, (row) =>
              row.kind === "blood-pressure"
                ? (row as ViatomLpBp2wBloodPressure).pulseRate
                : (row as ViatomLpBp2wEcgRecord).heartRate,
            ),
            unit: "bpm",
            origin: "recording-summary",
            validity: "not-specified",
            clockBasis: "record-index",
          };
        },
      },
    ]),
  ) as Routes<M, K>;
  return pullDevice<
    Record<string, never>,
    ViatomLpBp2wIndexConnection<K>,
    Reading<K>,
    Routes<M, K>
  >({
    id: `viatom:lpbp2w-${p.kind}-index`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const { bytes, receipt } = await a.acquire(signal),
        index = decodeViatomLpBp2wIndex(bytes, p),
        rows = index.records.filter((r) => r.uid === uid);
      let position = 0,
        closed = false;
      const check = () => {
        if (closed) throw new ViatomError("closed");
      };
      return {
        get closed() {
          return closed;
        },
        profile() {
          check();
          return {
            profile: p.profile,
            kind: p.kind,
            version: index.version,
            fileType: index.fileType,
            header: index.header.slice(),
            expectedUid: uid,
            selectedRecords: rows.length,
            integrity: "unverified",
            clockBasis: "native-seconds-unresolved",
          };
        },
        readBlock(requested = batch) {
          check();
          const n = viatomBound(requested, 1, 4096),
            start = position,
            count = Math.min(n, rows.length - position);
          position += count;
          return {
            start,
            count,
            done: position === rows.length,
            records: structuredClone(rows.slice(start, start + count)),
          };
        },
        index() {
          check();
          return structuredClone(index);
        },
        acquisition: () => (receipt ? structuredClone(receipt) : null),
        close() {
          closed = true;
        },
      };
    },
  });
}
