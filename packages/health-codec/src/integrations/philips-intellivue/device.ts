import { pullDevice, type PullRoute } from "../../api/pull.js";
import { healthGetters, type HealthMetric } from "../../api/types.js";
import { fields, integer } from "./binary.js";
import { assertDecodedIntellivueFrame } from "./codec.js";
import {
  IntellivueError as E,
  type IntellivueAttribute,
  type IntellivueNumeric,
  type IntellivueWave,
} from "./types.js";
import {
  snapshotIntellivueSource,
  snapshotIntellivueMetadata,
  type IntellivueSession,
  type IntellivueSessionMetadata,
  type IntellivueReading,
} from "./session.js";
interface LocationFilter {
  readonly contextIds?: readonly number[];
  readonly handles?: readonly number[];
}
export type IntellivueSelector = LocationFilter &
  (
    | {
        readonly kind: "numeric";
        readonly physioIds: readonly number[];
        readonly attributeIds?: readonly number[];
        readonly unitCodes?: readonly number[];
      }
    | {
        readonly kind: "wave";
        readonly physioIds: readonly number[];
        readonly attributeIds?: readonly number[];
      }
    | { readonly kind: "attributes"; readonly attributeIds: readonly number[] }
  );
/** Getters are explicitly configured by the host;mapping a name does not establish a monitor capability or clinical meaning. */
export type IntellivueMapping = {
  readonly profile?: true;
  readonly activity?: true;
} & Partial<
  Readonly<
    Record<Exclude<HealthMetric, "profile" | "activity">, IntellivueSelector>
  >
>;
export interface IntellivueSelection<T> {
  /** Original context/object/attribute coordinates;no flattening across sensors. Value and attribute reference the raw frame. */
  readonly records: readonly Readonly<{
    contextId: number;
    handle: number;
    attribute: IntellivueAttribute;
    value: T;
  }>[];
}
export type IntellivueMappedData<V> = V extends { kind: "numeric" }
  ? IntellivueSelection<IntellivueNumeric>
  : V extends { kind: "wave" }
    ? IntellivueSelection<IntellivueWave>
    : IntellivueSelection<IntellivueAttribute>;
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type IntellivueRoutes<M, C> = {
  readonly [K in Keys<M>]: PullRoute<
    C,
    IntellivueReading | IntellivueSessionMetadata
  > & {
    read(
      c: C,
    ): Promise<
      K extends "profile" ? IntellivueSessionMetadata : IntellivueReading
    >;
    select(
      r: K extends "profile" ? IntellivueSessionMetadata : IntellivueReading,
    ): K extends "profile"
      ? IntellivueSessionMetadata
      : K extends "activity"
        ? IntellivueReading
        : IntellivueMappedData<M[K]> | undefined;
  };
};
export interface IntellivueDeviceOptions<Input, C extends IntellivueSession> {
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
  readonly transport?: "intellivue-authorized-packets" | "intellivue-udp";
  /** Maximum unrelated packets per requested getter,default64,max4096. No hot indefinite discard loop. */ readonly maxSkippedReadings?: number;
}
function ids(input: unknown, required = false): readonly number[] | undefined {
  if (input === undefined) {
    if (required) throw new E("input");
    return;
  }
  if (!Array.isArray(input) || input.length < 1 || input.length > 256)
    throw new E("input");
  // Descriptor reads keep accessor entries/custom iterators out of host registration.
  const list: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d || !("value" in d)) throw new E("input");
    list.push(integer(d.value, 0, 65535));
  }
  if (new Set(list).size !== list.length) throw new E("input");
  for (const key of Reflect.ownKeys(input))
    if (
      key !== "length" &&
      (typeof key !== "string" ||
        !/^(0|[1-9][0-9]*)$/.test(key) ||
        Number(key) >= input.length)
    )
      throw new E("input");
  return Object.freeze(list);
}
function selector(input: unknown): IntellivueSelector {
  const s = fields(input, [
    "kind",
    "physioIds",
    "attributeIds",
    "contextIds",
    "handles",
    "unitCodes",
  ]);
  if (!["numeric", "wave", "attributes"].includes(s.kind as string))
    throw new E("input");
  if (
    (s.kind === "attributes" && s.physioIds !== undefined) ||
    (s.kind !== "numeric" && s.unitCodes !== undefined)
  )
    throw new E("input");
  return Object.freeze({
    kind: s.kind,
    contextIds: ids(s.contextIds),
    handles: ids(s.handles),
    attributeIds: ids(s.attributeIds, s.kind === "attributes"),
    ...(s.kind !== "attributes" ? { physioIds: ids(s.physioIds, true) } : {}),
    ...(s.kind === "numeric" ? { unitCodes: ids(s.unitCodes) } : {}),
  }) as IntellivueSelector;
}
function select(
  r: IntellivueReading,
  s: IntellivueSelector,
):
  | IntellivueSelection<
      IntellivueNumeric | IntellivueWave | IntellivueAttribute
    >
  | undefined {
  const records: {
    contextId: number;
    handle: number;
    attribute: IntellivueAttribute;
    value: IntellivueNumeric | IntellivueWave | IntellivueAttribute;
  }[] = [];
  const accept = (
    contextId: number,
    handle: number,
    a: IntellivueAttribute,
  ) => {
    if (
      (s.contextIds && !s.contextIds.includes(contextId)) ||
      (s.handles && !s.handles.includes(handle)) ||
      (s.attributeIds && !s.attributeIds.includes(a.id))
    )
      return;
    const add = (
      value: IntellivueNumeric | IntellivueWave | IntellivueAttribute,
    ) =>
      records.push(Object.freeze({ contextId, handle, attribute: a, value }));
    if (s.kind === "attributes") {
      add(a);
      return;
    }
    if (s.kind === "numeric") {
      const values =
        a.kind === "numeric"
          ? [a.value]
          : a.kind === "numeric-compound"
            ? a.values
            : [];
      for (const n of values)
        if (
          s.physioIds.includes(n.physioId) &&
          (!s.unitCodes || s.unitCodes.includes(n.unitCode))
        )
          add(n);
    } else {
      const values =
        a.kind === "wave"
          ? [a.value]
          : a.kind === "wave-compound"
            ? a.values
            : [];
      for (const w of values) if (s.physioIds.includes(w.physioId)) add(w);
    }
  };
  const f = r.frame;
  if (
    f.kind === "result" ||
    f.kind === "linked-result" ||
    f.kind === "invoke"
  ) {
    const c = f.command;
    if (c.kind === "action" && c.poll)
      for (const context of c.poll.contexts)
        for (const o of context.observations)
          for (const a of o.attributes) accept(context.contextId, o.handle, a);
    else if (c.kind === "get-result" || c.kind === "set-result")
      for (const a of c.attributes)
        accept(c.object.contextId, c.object.handle, a);
  }
  return records.length
    ? Object.freeze({ records: Object.freeze(records) })
    : undefined;
}
/** Familiar selected getters over one source-owned APDU cursor;concrete C native tools stay on .api.connection().
 * No implicit poll,association,unit conversion,quality filter,metadata cache or linked assembly. */
export function intellivueDevice<
  const M extends IntellivueMapping,
  Input = Record<string, never>,
  C extends IntellivueSession = IntellivueSession,
>(mapping: M, input: IntellivueDeviceOptions<Input, C>) {
  const m = fields(mapping, Object.keys(healthGetters)),
    o = fields(input, ["connect", "maxSkippedReadings", "transport"]);
  if (
    o.transport !== undefined &&
    o.transport !== "intellivue-authorized-packets" &&
    o.transport !== "intellivue-udp"
  )
    throw new E("input");
  if (!Object.keys(m).length || typeof o.connect !== "function")
    throw new E("input");
  const selected = new Map<string, true | IntellivueSelector>();
  for (const [k, v] of Object.entries(m)) {
    if (k === "profile" || k === "activity") {
      if (v !== true) throw new E("input");
      selected.set(k, true);
    } else selected.set(k, selector(v));
  }
  const states = new WeakMap<
    C,
    {
      source: IntellivueSession["source"];
      metadata: Readonly<IntellivueSessionMetadata>;
      next: number;
    }
  >();
  const next = async (c: C) => {
    const r = await c.read(),
      s = states.get(c)!;
    assertDecodedIntellivueFrame(r?.frame, s.metadata);
    if (
      !Number.isSafeInteger(s.next + 1) ||
      r.receivedDatagramIndex !== s.next ||
      !Number.isFinite(r.receivedTimeMs) ||
      r.frame.contextId !== s.metadata.contextId ||
      r.frame.raw.length > s.metadata.maxPacketBytes ||
      !r.source ||
      ["targetUserId", "connectionId", "deviceId", "transport"].some(
        (k) =>
          r.source[k as keyof typeof r.source] !==
          s.source[k as keyof typeof s.source],
      )
    )
      throw new E("format");
    if (
      r.peer &&
      (typeof r.peer.address !== "string" ||
        !r.peer.address.length ||
        !Number.isInteger(r.peer.port) ||
        r.peer.port < 1 ||
        r.peer.port > 65535)
    )
      throw new E("format");
    s.next++;
    return r;
  };
  const routes = Object.fromEntries(
    [...selected].map(([k, s]) => [
      k,
      k === "profile"
        ? {
            read: async (c: C) => states.get(c)!.metadata,
            select: (v: IntellivueSessionMetadata) => v,
          }
        : {
            read: next,
            select: (r: IntellivueReading) =>
              k === "activity" ? r : select(r, s as IntellivueSelector),
          },
    ]),
  ) as unknown as IntellivueRoutes<M, C>;
  return pullDevice<
    Input,
    C,
    IntellivueReading | IntellivueSessionMetadata,
    IntellivueRoutes<M, C>
  >({
    id: "philips-intellivue",
    transport: o.transport ?? "intellivue-authorized-packets",
    connect: o.connect as IntellivueDeviceOptions<Input, C>["connect"],
    routes,
    maxSkippedReadings: integer(o.maxSkippedReadings ?? 64, 1, 4096),
    validate: (c) => {
      const metadata = snapshotIntellivueMetadata(c.metadata());
      states.set(c, {
        source: snapshotIntellivueSource(c.source),
        metadata,
        next:
          metadata.mode === "active-read-only"
            ? metadata.initialDatagramIndex
            : 0,
      });
    },
  });
}
