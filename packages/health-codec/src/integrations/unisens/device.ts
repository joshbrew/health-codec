import { createSource, type SourceIdentity } from "../../core/index.js";
import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import type { HealthEventBatch, HealthEvent } from "../../api/types.js";
import {
  UnisensError,
  type UnisensBlock,
  type UnisensDataType,
  type UnisensNumericBlock,
  type UnisensSource,
  type UnisensOptions,
  type UnisensRecording,
} from "./types.js";
import { createUnisens } from "./recording.js";
import { unisensFilename } from "./metadata.js";
export type UnisensMetric =
  | "eeg"
  | "ecg"
  | "eog"
  | "emg"
  | "ppg"
  | "eda"
  | "temperature"
  | "pressure"
  | "bloodPressure"
  | "respiration"
  | "heartRate"
  | "hrv"
  | "oxygenSaturation"
  | "accelerometer"
  | "gyroscope"
  | "magnetometer"
  | "activity"
  | "power"
  | "nirs";
export interface UnisensSelection {
  readonly id: string;
  readonly dataType?: UnisensDataType;
  readonly channels?: readonly {
    readonly index: number;
    readonly name: string;
  }[];
  readonly fromRow?: number;
  readonly toRow?: number;
}
export type UnisensMapping = {
  readonly [K in UnisensMetric]?: UnisensSelection;
} & { readonly events?: UnisensSelection };
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Pin<S> = S extends { dataType: infer T extends UnisensDataType }
  ? T
  : UnisensDataType;
export interface UnisensReading {
  readonly source: Readonly<SourceIdentity>;
  readonly block: UnisensBlock;
}
export interface UnisensConnection extends UnisensRecording {
  /** A completed cursor returns an empty done=true block without polling or rereading the file. */
  read(id: string): Promise<UnisensReading>;
}
function terminal(block: UnisensBlock): UnisensBlock {
  const base = {
    ...block,
    firstRow: block.firstRow + block.rowCount,
    rowCount: 0,
    done: true,
    raw: block.raw instanceof Uint8Array ? new Uint8Array() : [],
  };
  if (block.kind === "event") return { ...base, kind: "event", events: [] };
  return {
    ...base,
    kind: block.kind,
    channels: block.channels.map((c) => ({
      ...c,
      digital: c.digital.slice(0, 0),
      ...(c.physical ? { physical: new Float64Array(0) } : {}),
    })),
    ...(block.sampleStamps
      ? {
          sampleStamps:
            block.sampleStamps instanceof BigInt64Array
              ? new BigInt64Array(0)
              : [],
        }
      : {}),
  } as UnisensBlock;
}
export type UnisensRoutes<M extends UnisensMapping> = {
  readonly [K in Keys<M>]: PullRoute<UnisensConnection, UnisensReading> & {
    select(
      r: UnisensReading,
    ): K extends "events"
      ? HealthEventBatch<UnisensReading> | undefined
      : UnisensNumericBlock<Pin<M[K]>> | undefined;
  };
};
export interface UnisensDeviceOptions {
  readonly source: SourceIdentity;
  readonly open: (
    signal: AbortSignal,
  ) => UnisensSource | Promise<UnisensSource>;
  readonly parser?: Omit<UnisensOptions, "signal">;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
}
/** One reader per manifest entry;different rates are never merged. Pins generate exact sample-array hints and are checked before common readiness. */
export function unisensDevice<const M extends UnisensMapping>(
  mapping: M,
  input: UnisensDeviceOptions,
): PullDeviceDefinition<
  Record<string, never>,
  UnisensConnection,
  UnisensReading,
  UnisensRoutes<M>
> {
  const source = createSource(input.source),
    allowed = [
      "eeg",
      "ecg",
      "eog",
      "emg",
      "ppg",
      "eda",
      "temperature",
      "pressure",
      "bloodPressure",
      "respiration",
      "heartRate",
      "hrv",
      "oxygenSaturation",
      "accelerometer",
      "gyroscope",
      "magnetometer",
      "activity",
      "power",
      "nirs",
      "events",
    ];
  if (
    !mapping ||
    typeof mapping !== "object" ||
    !Object.keys(mapping).length ||
    typeof input.open !== "function"
  )
    throw new UnisensError("input");
  const selections = Object.entries(mapping).map(([metric, value]) => {
    if (!allowed.includes(metric) || !value || typeof value !== "object")
      throw new UnisensError("input");
    const selected = {
      ...value,
      channels: value.channels?.map((c) => ({ ...c })),
    };
    unisensFilename(selected.id);
    return [metric, selected] as const;
  });
  if (new Set(selections.map(([, s]) => s.id)).size !== selections.length)
    throw new UnisensError("input");
  const parser = {
      ...input.parser,
      timeoutMs: input.timeoutMs ?? input.parser?.timeoutMs,
      closeTimeoutMs: input.closeTimeoutMs ?? input.parser?.closeTimeoutMs,
    },
    open = input.open;
  const routes = Object.fromEntries(
    selections.map(([metric, selection]) => [
      metric,
      {
        readerKey: selection.id,
        read: (c: UnisensConnection) => c.read(selection.id),
        select: (r: UnisensReading) => {
          const b = r.block;
          if (b.entry.id !== selection.id) return;
          if (metric === "events") {
            if (b.kind !== "event") return;
            const clockId = `unisens:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId, b.entry.id])}`,
              events: HealthEvent[] = b.events.flatMap((e) =>
                e.type === undefined
                  ? []
                  : [
                      {
                        clock:
                          typeof e.sampleStamp === "bigint"
                            ? {
                                kind: "sample",
                                index: e.sampleStamp,
                                sampleRateHz: b.entry.sampleRate,
                                clockId,
                              }
                            : {
                                kind: "device",
                                value:
                                  e.sampleStampText ?? String(e.sampleStamp),
                                unit: "sample-stamp",
                                clockId,
                              },
                        code: { system: "unisens:event-type", value: e.type },
                      },
                    ],
              );
            return { data: { events }, raw: [r], done: b.done };
          }
          if (b.kind === "event") return;
          return selection.channels
            ? {
                ...b,
                channels: selection.channels.map((c) => b.channels[c.index]),
              }
            : b;
        },
      },
    ]),
  ) as unknown as UnisensRoutes<M>;
  return pullDevice({
    id: "unisens:recording",
    transport: "file",
    routes,
    isDone: (r) => r.block.done,
    connect: (_unused, signal) => {
      const recording = createUnisens(open, { ...parser, signal }),
        iterators = new Map<string, AsyncGenerator<UnisensBlock>>(),
        ended = new Map<string, UnisensBlock>();
      return {
        ...recording,
        get closed() {
          return recording.closed;
        },
        async read(id) {
          await recording.ready;
          if (recording.closed) throw new UnisensError("closed");
          if (ended.has(id)) return { source, block: terminal(ended.get(id)!) };
          let iterator = iterators.get(id);
          if (!iterator) {
            const s = selections.find(([, s]) => s.id === id)?.[1];
            if (!s) throw new UnisensError("input");
            iterator = recording.blocks(id, {
              fromRow: s.fromRow,
              toRow: s.toRow,
            });
            iterators.set(id, iterator);
          }
          const next = await iterator.next();
          if (next.done) throw new UnisensError("format");
          if (next.value.done) {
            ended.set(id, terminal(next.value));
            await iterator.return(undefined);
          }
          return { source, block: next.value };
        },
      };
    },
    validate: (c) => {
      const header = c.metadata();
      for (const [metric, s] of selections) {
        const e = header.entries.find((e) => e.id === s.id);
        if (
          !e ||
          (metric === "events" && e.kind !== "event") ||
          (metric !== "events" && !["signal", "values"].includes(e.kind)) ||
          (s.dataType && (e.dataType ?? "double") !== s.dataType)
        )
          throw new UnisensError("unsupported");
        if (
          s.channels &&
          (!s.channels.length ||
            new Set(s.channels.map((c) => c.index)).size !==
              s.channels.length ||
            s.channels.some(
              (c) =>
                !Number.isInteger(c.index) ||
                c.index < 0 ||
                c.index >= e.channels.length ||
                e.channels[c.index] !== c.name,
            ))
        )
          throw new UnisensError("input");
      }
    },
  });
}
