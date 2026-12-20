import { pullDevice, type PullRoute } from "../../api/pull.js";
import { healthGetters, type HealthMetric } from "../../api/types.js";
import {
  DatexError as E,
  type DatexWaveform,
  type DatexWaveformName,
  type DatexOpaqueSubrecord,
  type DatexSubrecord,
} from "./types.js";
import type {
  DatexGroup,
  DatexPhysiology,
  DatexPhysiologyClass,
  DatexPhysiologyDataMap,
} from "./physiology-types.js";
import { fields, bounded } from "./validation.js";
import { datexNumericFields } from "./physiology-fields.js";
import { datexWaveformNames } from "./codec.js";
import { assertDatexRecord } from "./codec.js";
import {
  snapshotDatexSource,
  snapshotDatexMetadata,
  type DatexSession,
  type DatexReading,
  type DatexFeedMetadata,
} from "./session.js";
type GroupNames<C extends DatexPhysiologyClass> = {
  [
    G in keyof DatexPhysiologyDataMap[C]
  ]: DatexPhysiologyDataMap[C][G] extends DatexGroup<object> ? G : never;
}[keyof DatexPhysiologyDataMap[C]] &
  string;
type Values<C extends DatexPhysiologyClass, G extends GroupNames<C>> =
  DatexPhysiologyDataMap[C][G] extends DatexGroup<infer V> ? V : never;
type NumberKeys<T> = {
  [K in keyof T]: T[K] extends number ? K : never;
}[keyof T] &
  string;
export type DatexNumericSelector = {
  [C in DatexPhysiologyClass]: {
    [G in GroupNames<C>]: {
      readonly kind: "numeric";
      readonly class: C;
      readonly group: G;
      readonly fields: readonly NumberKeys<Values<C, G>>[];
    };
  }[GroupNames<C>];
}[DatexPhysiologyClass];
interface LocationFilter {
  readonly plugIds?: readonly number[];
  readonly driLevels?: readonly number[];
}
export type DatexSelector = LocationFilter &
  (
    | DatexNumericSelector
    | {
        readonly kind: "waveform";
        readonly names: readonly DatexWaveformName[];
      }
    | {
        readonly kind: "physiology";
        readonly classes: readonly (DatexPhysiologyClass | "unknown")[];
      }
    | {
        readonly kind: "opaque";
        readonly mainTypes: readonly number[];
        readonly subtypes?: readonly number[];
      }
  );
export type DatexMapping = {
  readonly profile?: true;
  readonly activity?: true;
} & Partial<
  Readonly<Record<Exclude<HealthMetric, "profile" | "activity">, DatexSelector>>
>;
/** Selected values reference the original native subrecord. No units,clock conversion or status filtering is invented. */
export interface DatexSelection<V> {
  readonly records: readonly {
    readonly subrecord: DatexSubrecord;
    readonly value: V;
  }[];
}
export type DatexMappedData<S> = S extends { kind: "waveform" }
  ? DatexSelection<DatexWaveform>
  : S extends { kind: "physiology"; classes: readonly (infer C)[] }
    ? DatexSelection<Extract<DatexPhysiology, { class: C }>>
    : S extends {
          kind: "numeric";
          class: infer C extends DatexPhysiologyClass;
          group: infer G;
          fields: readonly (infer F)[];
        }
      ? G extends GroupNames<C>
        ? DatexSelection<{
            readonly group: DatexPhysiologyDataMap[C][G];
            readonly values: Pick<Values<C, G>, Extract<F, keyof Values<C, G>>>;
          }>
        : never
      : DatexSelection<DatexOpaqueSubrecord>;
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type DatexRoutes<M, C> = {
  readonly [K in Keys<M>]: PullRoute<C, DatexReading | DatexFeedMetadata> & {
    read(c: C): Promise<K extends "profile" ? DatexFeedMetadata : DatexReading>;
    select(
      r: K extends "profile" ? DatexFeedMetadata : DatexReading,
    ): K extends "profile"
      ? DatexFeedMetadata
      : K extends "activity"
        ? DatexReading
        : DatexMappedData<M[K]> | undefined;
  };
};
export interface DatexDeviceOptions<Input, C extends DatexSession> {
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
  /** Maximum unrelated records consumed for one getter,default64,max4096. */ readonly maxSkippedReadings?: number;
}
const classes = ["basic", "ext1", "ext2", "ext3", "unknown"] as const;
const names = datexWaveformNames;
const numericGroups: Readonly<
  Record<DatexPhysiologyClass, Readonly<Record<string, readonly string[]>>>
> = datexNumericFields;
function list(
  value: unknown,
  accept: (v: unknown) => boolean,
): readonly unknown[] {
  if (!Array.isArray(value) || !value.length || value.length > 256)
    throw new E("input");
  const out: unknown[] = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d) || !accept(d.value)) throw new E("input");
    out.push(d.value);
  }
  if (
    Reflect.ownKeys(value).some(
      (k) =>
        k !== "length" &&
        (typeof k !== "string" ||
          !/^\d+$/.test(k) ||
          String(Number(k)) !== k ||
          Number(k) >= value.length),
    ) ||
    new Set(out).size !== out.length
  )
    throw new E("input");
  return Object.freeze(out);
}
function selector(value: unknown): DatexSelector {
  const s = fields(value, [
      "kind",
      "class",
      "group",
      "fields",
      "names",
      "classes",
      "mainTypes",
      "subtypes",
      "plugIds",
      "driLevels",
    ]),
    allowed =
      s.kind === "numeric"
        ? ["class", "group", "fields"]
        : s.kind === "waveform"
          ? ["names"]
          : s.kind === "physiology"
            ? ["classes"]
            : s.kind === "opaque"
              ? ["mainTypes", "subtypes"]
              : undefined;
  if (
    !allowed ||
    Object.keys(s).some(
      (k) => !["kind", "plugIds", "driLevels", ...allowed].includes(k),
    )
  )
    throw new E("input");
  const u16 = (x: unknown) =>
      typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 65535,
    u8 = (x: unknown) => u16(x) && (x as number) <= 255;
  const location = {
    ...(s.plugIds === undefined ? {} : { plugIds: list(s.plugIds, u16) }),
    ...(s.driLevels === undefined ? {} : { driLevels: list(s.driLevels, u8) }),
  };
  if (s.kind === "numeric") {
    if (
      typeof s.class !== "string" ||
      !Object.hasOwn(numericGroups, s.class) ||
      typeof s.group !== "string" ||
      !Object.hasOwn(numericGroups[s.class as DatexPhysiologyClass], s.group)
    )
      throw new E("input");
    const keys = numericGroups[s.class as DatexPhysiologyClass][s.group];
    return Object.freeze({
      ...location,
      kind: s.kind,
      class: s.class,
      group: s.group,
      fields: list(s.fields, (x) => typeof x === "string" && keys.includes(x)),
    }) as DatexSelector;
  }
  if (s.kind === "waveform")
    return Object.freeze({
      ...location,
      kind: s.kind,
      names: list(s.names, (x) => typeof x === "string" && names.includes(x)),
    }) as DatexSelector;
  if (s.kind === "physiology")
    return Object.freeze({
      ...location,
      kind: s.kind,
      classes: list(
        s.classes,
        (x) =>
          typeof x === "string" && (classes as readonly string[]).includes(x),
      ),
    }) as DatexSelector;
  return Object.freeze({
    ...location,
    kind: s.kind,
    mainTypes: list(s.mainTypes, u16),
    ...(s.subtypes === undefined ? {} : { subtypes: list(s.subtypes, u8) }),
  }) as DatexSelector;
}
function select(
  reading: DatexReading,
  s: DatexSelector,
): DatexSelection<unknown> | undefined {
  const r = reading.frame.record;
  if (
    (s.plugIds && !s.plugIds.includes(r.header.plugId)) ||
    (s.driLevels && !s.driLevels.includes(r.header.driLevel))
  )
    return;
  const records: { subrecord: DatexSubrecord; value: unknown }[] = [];
  for (const p of r.subrecords) {
    if (
      s.kind === "waveform" &&
      p.kind === "waveform" &&
      s.names.includes(p.name)
    )
      records.push({ subrecord: p, value: p });
    else if (
      s.kind === "physiology" &&
      p.kind === "physiology" &&
      s.classes.includes(p.class)
    )
      records.push({ subrecord: p, value: p });
    else if (
      s.kind === "opaque" &&
      p.kind === "opaque" &&
      s.mainTypes.includes(r.header.mainType) &&
      (!s.subtypes || s.subtypes.includes(p.descriptor.type))
    )
      records.push({ subrecord: p, value: p });
    else if (
      s.kind === "numeric" &&
      p.kind === "physiology" &&
      p.class === s.class
    ) {
      const group = (
        p.data as unknown as Record<string, DatexGroup<Record<string, number>>>
      )[s.group];
      const values = Object.fromEntries(
        s.fields.map((key) => [key, group.values[key]]),
      );
      records.push({
        subrecord: p,
        value: { group, values: Object.freeze(values) },
      });
    }
  }
  return records.length
    ? Object.freeze({ records: Object.freeze(records) })
    : undefined;
}
/** Selected familiar getters over one source-owned cursor. Native session tools remain on .api.connection(). */
export function datexDevice<
  const M extends DatexMapping,
  Input = Record<string, never>,
  C extends DatexSession = DatexSession,
>(mapping: M, input: DatexDeviceOptions<Input, C>) {
  const m = fields(mapping, Object.keys(healthGetters)),
    o = fields(input, ["connect", "maxSkippedReadings"]);
  if (!Object.keys(m).length || typeof o.connect !== "function")
    throw new E("input");
  const selections = new Map<string, true | DatexSelector>();
  for (const [k, v] of Object.entries(m)) {
    if (k === "profile" || k === "activity") {
      if (v !== true) throw new E("input");
      selections.set(k, true);
    } else selections.set(k, selector(v));
  }
  const states = new WeakMap<
    C,
    {
      source: Readonly<DatexSession["source"]>;
      metadata: Readonly<DatexFeedMetadata>;
      next: number;
    }
  >();
  const next = async (c: C) => {
    const r = await c.read(),
      s = states.get(c)!;
    assertDatexRecord(r?.frame?.record);
    if (
      !Number.isSafeInteger(s.next + 1) ||
      r.receivedPacketIndex !== s.next ||
      !Number.isFinite(r.receivedTimeMs) ||
      r.frame.record.profile !== s.metadata.profile ||
      r.frame.record.raw.length > s.metadata.maxRecordBytes ||
      r.frame.record.subrecords.length > s.metadata.maxSubrecords ||
      !r.source ||
      ["targetUserId", "connectionId", "deviceId", "transport"].some(
        (k) =>
          r.source[k as keyof typeof r.source] !==
          s.source[k as keyof typeof s.source],
      )
    )
      throw new E("format");
    s.next++;
    return r;
  };
  const routes = Object.fromEntries(
    [...selections].map(([k, s]) => [
      k,
      k === "profile"
        ? {
            read: async (c: C) => states.get(c)!.metadata,
            select: (v: DatexFeedMetadata) => v,
          }
        : {
            read: next,
            select: (r: DatexReading) =>
              k === "activity" ? r : select(r, s as DatexSelector),
          },
    ]),
  ) as unknown as DatexRoutes<M, C>;
  return pullDevice<
    Input,
    C,
    DatexReading | DatexFeedMetadata,
    DatexRoutes<M, C>
  >({
    id: "ge-datex",
    transport: "datex-authorized-serial",
    connect: o.connect as DatexDeviceOptions<Input, C>["connect"],
    routes,
    maxSkippedReadings: bounded(o.maxSkippedReadings ?? 64, 1, 4096),
    validate: (c) => {
      states.set(c, {
        source: snapshotDatexSource(c.source),
        metadata: snapshotDatexMetadata(c.metadata()),
        next: 0,
      });
    },
  });
}
