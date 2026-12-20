import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import { openNovelAscii } from "./client.js";
import {
  NovelError,
  type NovelProfile,
  type NovelMapping,
  type NovelOptions,
  type NovelInput,
  type NovelReading,
  type NovelHeader,
  type NovelConnection,
  type NovelSignal,
  type NovelBatch,
} from "./types.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type NovelData<P extends NovelProfile, K> = K extends "profile"
  ? NovelHeader<P>
  : K extends "activity"
    ? NovelBatch<P>
    : NovelSignal;
export type NovelRoutes<P extends NovelProfile, M> = {
  readonly [K in Keys<M>]: PullRoute<NovelConnection<P>, NovelReading<P>> & {
    select(r: NovelReading<P>): NovelData<P, K>;
  };
};
export type NovelDeviceOptions<P extends NovelProfile> = Omit<
  NovelOptions<P>,
  "signal"
> & {
  readonly open: (signal: AbortSignal) => NovelInput | Promise<NovelInput>;
};
/** Few-line typed pressure/force/motion setup,one bounded demand cursor and complete original native export on .api. */
export function novelAsciiDevice<
  const P extends NovelProfile,
  const M extends NovelMapping<P>,
>(profile: P, mapping: M, input: NovelDeviceOptions<P>) {
  const o = { ...input },
    source = createSource(o.source),
    selected = { ...mapping },
    allowed =
      profile === "pedar-asc-99"
        ? ["pressure", "activity", "profile"]
        : ["force", "accelerometer", "activity", "profile"];
  if (
    !["pedar-asc-99", "loadsol-ios-ascii"].includes(profile) ||
    typeof o.open !== "function" ||
    !Object.keys(selected).length ||
    Object.entries(selected).some(
      ([k, v]) => !allowed.includes(k) || v !== true,
    )
  )
    throw new NovelError("input");
  const options = {
    ...o,
    columns: o.columns ? structuredClone(o.columns) : undefined,
  } as NovelDeviceOptions<P>;
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c: NovelConnection<P>) =>
          k === "profile"
            ? {
                source,
                batch: {
                  header: c.metadata(),
                  rowStart: 0,
                  rows: 0,
                  columns: [],
                  rawRows: [],
                  done: false,
                },
              }
            : c.read(),
        select: (r: NovelReading<P>) => {
          const b = r.batch;
          if (k === "profile") return b.header;
          if (k === "activity") return b;
          return {
            rowStart: b.rowStart,
            rows: b.rows,
            done: b.done,
            channels: b.columns
              .filter((c) => c.column.kind === k)
              .map((c) => ({
                ...c,
                times: b.columns[c.column.clockColumn!].values,
                clock: {
                  kind: "device",
                  unit: "s",
                  clockId: `novel:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId, c.column.clockColumn])}`,
                },
              })),
          };
        },
      },
    ]),
  ) as NovelRoutes<P, M>;
  return pullDevice<
    Record<string, never>,
    NovelConnection<P>,
    NovelReading<P>,
    NovelRoutes<P, M>
  >({
    id: `novel:${profile}`,
    transport: source.transport,
    routes,
    connect: async (_input, signal) =>
      openNovelAscii(profile, await options.open(signal), {
        ...options,
        source,
        signal,
      } as NovelOptions<P>),
    validate: (c) => {
      for (const k of Object.keys(selected))
        if (
          !["profile", "activity"].includes(k) &&
          !c.metadata().columns.some((c) => c.kind === k)
        )
          throw new NovelError("input");
    },
    isDone: (r) => r.batch.done,
  });
}
