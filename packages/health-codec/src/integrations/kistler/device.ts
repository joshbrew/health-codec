import { pullDevice, type PullRoute } from "../../api/pull.js";
import { readKistlerHeader } from "./header.js";
import { kistlerObject, validateKistlerDatOptions } from "./options.js";
import {
  KistlerError,
  type KistlerDatFile,
  type KistlerDatHeader,
  type KistlerDatBatch,
} from "./types.js";
export type KistlerForceUnit = "N" | "kN" | "lbf" | "kgf";
export type KistlerTorqueUnit = "N*m" | "N*mm" | "lbf*in" | "lbf*ft";
/** Host assertion of a stored native channel's meaning. No summation,unit
 * conversion,calibration or net-force/vector derivation is performed. */
export interface KistlerDatChannel<Unit extends string = string> {
  readonly channel: number;
  readonly unit: Unit;
  readonly axis?: string;
}
export interface KistlerDatMapping {
  readonly activity?: true;
  readonly profile?: true;
  readonly force?: readonly KistlerDatChannel<KistlerForceUnit>[];
  readonly torque?: readonly KistlerDatChannel<KistlerTorqueUnit>[];
}
export type KistlerDatDeviceConnection = Omit<KistlerDatFile, "close"> & {
  close(): unknown;
};
export interface KistlerDatDeviceOptions<
  Input,
  C extends KistlerDatDeviceConnection,
> {
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
/** Shared full native planar matrix. A selected sample is
 * values[channels[index].channel*stride+row],where stride is this batch's rows.
 * Unselected channels do not acquire the selected physical meaning/unit. */
export interface KistlerDatSignal<Unit extends string = string> {
  readonly source: KistlerDatBatch["source"];
  readonly header: KistlerDatHeader;
  readonly rowStart: number;
  readonly rows: number;
  readonly layout: "channel-major";
  readonly stride: number;
  readonly values: Float32Array;
  readonly finite: Uint8Array;
  readonly ranges: KistlerDatBatch["ranges"];
  readonly channels: readonly KistlerDatChannel<Unit>[];
  readonly done: boolean;
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Unit<M, K extends keyof M> = M[K] extends readonly KistlerDatChannel<
  infer U
>[]
  ? U
  : never;
export type KistlerDatRoutes<C extends KistlerDatDeviceConnection, M> = {
  readonly [K in Keys<M>]: PullRoute<C, KistlerDatBatch | KistlerDatHeader> & {
    read(
      c: C,
    ): Promise<K extends "profile" ? KistlerDatHeader : KistlerDatBatch>;
    select(
      r: K extends "profile" ? KistlerDatHeader : KistlerDatBatch,
    ): K extends "profile"
      ? KistlerDatHeader
      : K extends "activity"
        ? KistlerDatBatch
        : KistlerDatSignal<Unit<M, K>>;
  };
};
function channels(v: unknown, units: readonly string[]) {
  if (
    !Array.isArray(v) ||
    Object.getPrototypeOf(v) !== Array.prototype ||
    v.length < 1 ||
    v.length > 8 ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new KistlerError("input");
  const seen = new Set<number>(),
    out: KistlerDatChannel[] = [];
  for (let j = 0; j < v.length; j++) {
    const d = Object.getOwnPropertyDescriptor(v, String(j));
    if (!d?.enumerable || !("value" in d)) throw new KistlerError("input");
    const b = kistlerObject(d.value, ["channel", "unit", "axis"]);
    if (
      !Number.isSafeInteger(b.channel) ||
      (b.channel as number) < 0 ||
      (b.channel as number) > 7 ||
      seen.has(b.channel as number) ||
      !units.includes(b.unit as string) ||
      (b.axis !== undefined &&
        (typeof b.axis !== "string" ||
          !b.axis.length ||
          b.axis.length > 32 ||
          /[\x00-\x1f\x7f]/.test(b.axis)))
    )
      throw new KistlerError("input");
    seen.add(b.channel as number);
    out.push(
      Object.freeze({
        channel: b.channel as number,
        unit: b.unit as string,
        ...(b.axis === undefined ? {} : { axis: b.axis as string }),
      }),
    );
  }
  return Object.freeze(out);
}
function identity(h: KistlerDatHeader) {
  if (
    !h ||
    !Array.isArray(h.tableDimensions) ||
    h.tableDimensions.length !== 2 ||
    !h.device ||
    !Array.isArray(h.device.strings) ||
    h.device.strings.length !== 3
  )
    throw new KistlerError("format");
  for (let j = 0; j < 3; j++)
    if (
      typeof h.device.strings[j] !== "string" ||
      h.device.strings[j].length > 255
    )
      throw new KistlerError("format");
  return [
    h.profile,
    h.marker,
    h.tableDimensions[0],
    h.tableDimensions[1],
    h.channels,
    h.sampleCount,
    h.sampleRate,
    h.resolutionWord,
    h.deviceOffset,
    h.dataOffset,
    h.layout,
    h.device.strings[0],
    h.device.strings[1],
    h.device.strings[2],
  ];
}
async function metadata(h: KistlerDatHeader) {
  const raw = h?.raw;
  if (
    !(raw instanceof Uint8Array) ||
    !(raw.buffer instanceof ArrayBuffer) ||
    raw.buffer.byteLength > 65536 ||
    raw.length > 65536
  )
    throw new KistlerError("format");
  const parsed = await readKistlerHeader(async (at, n) => {
    if (at + n > raw.length) throw new KistlerError("format");
    return raw.slice(at, at + n);
  }, 10000000);
  const same = (a: unknown, b: unknown): boolean => {
    if (b instanceof Uint8Array)
      return (
        a instanceof Uint8Array &&
        a.buffer instanceof ArrayBuffer &&
        a.buffer.byteLength <= 65536 &&
        a.length === b.length &&
        b.every((n, j) => a[j] === n)
      );
    if (Array.isArray(b))
      return (
        Array.isArray(a) &&
        a.length === b.length &&
        b.every((n, j) => same(a[j], n))
      );
    if (b && typeof b === "object")
      return (
        !!a &&
        typeof a === "object" &&
        Object.entries(b).every(([k, v]) =>
          same((a as Record<string, unknown>)[k], v),
        )
      );
    return Object.is(a, b);
  };
  if (!same(h, parsed)) throw new KistlerError("format");
  return h;
}
/** Familiar selected getters and complete concrete native .api over one finite
 * cursor. Profile consumes no rows. Activity exposes the original native batch.
 * Force/torque share the full planar arrays;mapping declares stored meaning. */
export function kistlerDatDevice<
  const M extends KistlerDatMapping,
  Input,
  C extends KistlerDatDeviceConnection,
>(mapping: M, options: KistlerDatDeviceOptions<Input, C>) {
  const selected = kistlerObject(mapping, [
      "activity",
      "profile",
      "force",
      "torque",
    ]),
    o = kistlerObject(options, ["connect"]);
  if (!Object.keys(selected).length || typeof o.connect !== "function")
    throw new KistlerError("input");
  for (const k of ["activity", "profile"])
    if (k in selected && selected[k] !== true) throw new KistlerError("input");
  const binds: Partial<
    Record<"force" | "torque", readonly KistlerDatChannel[]>
  > = {};
  if ("force" in selected)
    binds.force = channels(selected.force, ["N", "kN", "lbf", "kgf"]);
  if ("torque" in selected)
    binds.torque = channels(selected.torque, [
      "N*m",
      "N*mm",
      "lbf*in",
      "lbf*ft",
    ]);
  if (
    binds.force?.some((f) => binds.torque?.some((t) => t.channel === f.channel))
  )
    throw new KistlerError("input");
  const states = new WeakMap<
    C,
    {
      header: KistlerDatHeader;
      identity: readonly unknown[];
      source: KistlerDatBatch["source"];
      nextRow: number;
    }
  >();
  const next = async (c: C) => {
    const s = states.get(c)!,
      r = await c.read();
    if (!r)
      throw new KistlerError(
        s.nextRow === s.header.sampleCount ? "closed" : "format",
      );
    const id = identity(r.header);
    if (
      id.length !== s.identity.length ||
      id.some((n, j) => !Object.is(n, s.identity[j])) ||
      ["targetUserId", "connectionId", "deviceId", "transport"].some(
        (k) =>
          r.source[k as keyof typeof r.source] !==
          s.source[k as keyof typeof s.source],
      ) ||
      r.layout !== "channel-major" ||
      !Number.isSafeInteger(r.rows) ||
      r.rows < 1 ||
      r.rows > 4096 ||
      r.rowStart !== s.nextRow ||
      s.nextRow + r.rows > s.header.sampleCount ||
      r.done !== (s.nextRow + r.rows === s.header.sampleCount) ||
      !Array.isArray(r.shape) ||
      r.shape.length !== 2 ||
      r.shape[0] !== 8 ||
      r.shape[1] !== r.rows ||
      !(r.values instanceof Float32Array) ||
      !(r.values.buffer instanceof ArrayBuffer) ||
      r.values.buffer.byteLength > 16777216 ||
      r.values.length !== 8 * r.rows ||
      !(r.finite instanceof Uint8Array) ||
      !(r.finite.buffer instanceof ArrayBuffer) ||
      r.finite.buffer.byteLength > 16777216 ||
      r.finite.length !== r.values.length ||
      !(r.raw instanceof Uint8Array) ||
      !(r.raw.buffer instanceof ArrayBuffer) ||
      r.raw.buffer.byteLength > 16777216 ||
      r.raw.length !== r.rows * 32 ||
      !Array.isArray(r.ranges) ||
      r.ranges.length !== 8
    )
      throw new KistlerError("format");
    for (let ch = 0; ch < 8; ch++) {
      const q = r.ranges[ch];
      if (
        !q ||
        q.channel !== ch ||
        q.fileOffset !==
          s.header.dataOffset + (ch * s.header.sampleCount + s.nextRow) * 4 ||
        q.length !== r.rows * 4 ||
        q.batchByteOffset !== ch * r.rows * 4
      )
        throw new KistlerError("format");
    }
    s.nextRow += r.rows;
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      k === "profile"
        ? {
            read: async (c: C) => states.get(c)!.header,
            select: (h: KistlerDatHeader) => h,
          }
        : {
            read: next,
            select: (r: KistlerDatBatch) =>
              k === "activity"
                ? r
                : {
                    source: r.source,
                    header: r.header,
                    rowStart: r.rowStart,
                    rows: r.rows,
                    layout: r.layout,
                    stride: r.rows,
                    values: r.values,
                    finite: r.finite,
                    ranges: r.ranges,
                    channels: binds[k as "force" | "torque"]!,
                    done: r.done,
                  },
          },
    ]),
  ) as unknown as KistlerDatRoutes<C, M>;
  return pullDevice<
    Input,
    C,
    KistlerDatBatch | KistlerDatHeader,
    KistlerDatRoutes<C, M>
  >({
    id: "kistler-dat",
    transport: "file",
    connect: o.connect as KistlerDatDeviceOptions<Input, C>["connect"],
    routes,
    validate: async (c) => {
      const h = await metadata(c.metadata()),
        source = validateKistlerDatOptions({
          profile: "observed-dll1-planar-f32-le",
          source: c.source,
        }).source;
      states.set(c, {
        header: h,
        identity: Object.freeze(identity(h)),
        source,
        nextRow: 0,
      });
    },
    isDone: (r) => "done" in r && r.done,
  });
}
