import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  bp3Acquisition,
  type ViatomBp3Input,
  type ViatomBp3Acquisition,
} from "./acquisition.js";
import { bp3IndexPolicy, decodeViatomBp3Index } from "./codec.js";
import type {
  ViatomBp3IndexOptions,
  ViatomBp3Index,
  ViatomBp3IndexRecord,
  ViatomBp3BloodPressure,
  ViatomBp3EcgRecord,
} from "./types.js";
type Kind = "blood-pressure" | "ecg";
type Input<K extends Kind> = ViatomBp3IndexOptions<K> &
  Omit<ViatomBp3Input, "native" | "bytes"> &
  (
    | { readonly bytes: Uint8Array; readonly native?: never }
    | {
        readonly bytes?: never;
        readonly native: Omit<
          NonNullable<ViatomBp3Input["native"]>,
          "fileName"
        >;
      }
  ) & { readonly expectedUid: number; readonly batchRecords?: number };
export type ViatomBp3IndexDeviceOptions<K extends Kind> = Input<K>;
type Mapping<K> = {
  readonly heartRate?: true;
  readonly profile?: true;
} & (K extends "blood-pressure" ? { readonly bloodPressure?: true } : {});
type Keys<M> = {
  [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
export interface ViatomBp3IndexProfile<K extends Kind> {
  readonly profile: "bp3-sdk139-stored";
  readonly kind: K;
  readonly version: number;
  readonly fileType: number;
  readonly header: Uint8Array;
  readonly expectedUid: number;
  readonly selectedRecords: number;
  readonly integrity: "unverified";
  readonly clockBasis: "native-seconds-unresolved";
}
export interface ViatomBp3IndexConnection<K extends Kind> {
  readonly closed: boolean;
  profile(): ViatomBp3IndexProfile<K>;
  readBlock(records?: number): {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomBp3IndexRecord<K>[];
  };
  /** Full native multi-user index,local administrative access. Do not forward without device-user authorization. */ index(): ViatomBp3Index<K>;
  acquisition(): ViatomBp3Acquisition | null;
  close(): void;
}
type Reading<K extends Kind> =
  | {
      readonly source: ViatomBp3Input["source"];
      readonly metadata: ViatomBp3IndexProfile<K>;
      readonly kind: "profile";
      readonly done: true;
    }
  | {
      readonly source: ViatomBp3Input["source"];
      readonly metadata: ViatomBp3IndexProfile<K>;
      readonly kind: "records";
      readonly block: ReturnType<ViatomBp3IndexConnection<K>["readBlock"]>;
      readonly done: boolean;
    };
export interface ViatomBp3IndexHeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly origin: "recording-summary";
  readonly validity: "not-specified";
  readonly clockBasis: "record-index";
}
type Data<P, K extends Kind> = P extends "profile"
  ? ViatomBp3IndexProfile<K>
  : P extends "bloodPressure"
    ? { readonly records: readonly ViatomBp3BloodPressure[] }
    : ViatomBp3IndexHeartRate;
type Routes<M, K extends Kind> = {
  readonly [P in Keys<M>]: PullRoute<
    ViatomBp3IndexConnection<K>,
    Reading<K>
  > & { select(r: Reading<K>): Data<P, K> | undefined };
};
/** Finite common BP/HR getters select ONE explicitly chosen device UID. Native indexes retain all users on .api.
 * getBloodPressure/getHeartRate consume one shared record cursor;use .raw for all fields of each returned record.
 */
export function viatomBp3IndexDevice<
  const K extends Kind,
  const M extends Mapping<K>,
>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>,
  input: Input<K>,
) {
  const p = bp3IndexPolicy(input),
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
  const a = bp3Acquisition(
    native !== undefined
      ? ({
          ...input,
          native: native && {
            ...native,
            fileName: p.kind === "ecg" ? "ecg.list" : "bp.list",
          },
        } as ViatomBp3Input)
      : (input as ViatomBp3Input),
    p.maxBytes,
  );
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (c: ViatomBp3IndexConnection<K>): Promise<Reading<K>> => {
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
                ? (row as ViatomBp3BloodPressure).pulseRate
                : (row as ViatomBp3EcgRecord).heartRate,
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
    ViatomBp3IndexConnection<K>,
    Reading<K>,
    Routes<M, K>
  >({
    id: `viatom:bp3-${p.kind}-index`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const { bytes, receipt } = await a.acquire(signal),
        index = decodeViatomBp3Index(bytes, p),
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
