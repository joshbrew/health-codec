import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import { amtiObject } from "./options.js";
import { validateAmtiBsfHeader } from "./header.js";
import {
  AmtiError,
  type AmtiBsfFile,
  type AmtiBsfBatch,
  type AmtiBsfHeader,
} from "./types.js";
export type AmtiForceUnit = "N" | "kN" | "lbf" | "kgf";
export type AmtiTorqueUnit = "N*m" | "N*mm" | "lbf*in" | "lbf*ft";
/** Explicit host assertion of the stored column's meaning. No unit conversion,
 * native instrument-channel remapping or calibration is implied. */
export interface AmtiBsfColumn<Unit extends string = string> {
  readonly column: number;
  readonly unit: Unit;
  readonly axis?: string;
}
export interface AmtiBsfMapping {
  readonly activity?: true;
  readonly profile?: true;
  readonly force?: readonly AmtiBsfColumn<AmtiForceUnit>[];
  readonly torque?: readonly AmtiBsfColumn<AmtiTorqueUnit>[];
}
export type AmtiBsfDeviceConnection = Omit<AmtiBsfFile, "close"> & {
  close(): unknown;
};
export interface AmtiBsfDeviceOptions<
  Input,
  C extends AmtiBsfDeviceConnection,
> {
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
/** Zero-copy native matrix plus explicit selected column descriptors. Read a
 * selected value as values[row*stride+channels[index].column]. Other columns
 * remain native and are not assigned the selected unit. */
export interface AmtiBsfSignal<Unit extends string = string> {
  readonly source: AmtiBsfBatch["source"];
  readonly header: AmtiBsfHeader;
  readonly rowStart: number;
  readonly rows: number;
  readonly stride: number;
  readonly values: Float64Array;
  readonly finite: Uint8Array;
  readonly channels: readonly AmtiBsfColumn<Unit>[];
  readonly done: boolean;
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Unit<M, K extends keyof M> = M[K] extends readonly AmtiBsfColumn<infer U>[]
  ? U
  : never;
export type AmtiBsfRoutes<C extends AmtiBsfDeviceConnection, M> = {
  readonly [K in Keys<M>]: PullRoute<C, AmtiBsfBatch | AmtiBsfHeader> & {
    read(c: C): Promise<K extends "profile" ? AmtiBsfHeader : AmtiBsfBatch>;
    select(
      r: K extends "profile" ? AmtiBsfHeader : AmtiBsfBatch,
    ): K extends "profile"
      ? AmtiBsfHeader
      : K extends "activity"
        ? AmtiBsfBatch
        : AmtiBsfSignal<Unit<M, K>>;
  };
};
function columns(value: unknown, units: readonly string[]) {
  if (
    !Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Array.prototype ||
    value.length < 1 ||
    value.length > 2048 ||
    Reflect.ownKeys(value).length !== value.length + 1
  )
    throw new AmtiError("input");
  const seen = new Set<number>(),
    out: AmtiBsfColumn[] = [];
  for (let j = 0; j < value.length; j++) {
    const d = Object.getOwnPropertyDescriptor(value, String(j));
    if (!d?.enumerable || !("value" in d)) throw new AmtiError("input");
    const b = amtiObject(d.value, ["column", "unit", "axis"]);
    if (
      !Number.isSafeInteger(b.column) ||
      (b.column as number) < 0 ||
      (b.column as number) > 2047 ||
      seen.has(b.column as number) ||
      !units.includes(b.unit as string) ||
      (b.axis !== undefined &&
        (typeof b.axis !== "string" ||
          !b.axis.length ||
          b.axis.length > 32 ||
          /[\x00-\x1f\x7f]/.test(b.axis)))
    )
      throw new AmtiError("input");
    seen.add(b.column as number);
    out.push(
      Object.freeze({
        column: b.column as number,
        unit: b.unit as string,
        ...(b.axis === undefined ? {} : { axis: b.axis as string }),
      }),
    );
  }
  return Object.freeze(out);
}
function identity(h: AmtiBsfHeader): readonly unknown[] {
  return [
    h.profile,
    h.version,
    h.channels,
    h.sampleCount,
    h.dataOffset,
    h.main.rate,
    h.main.trl_lth,
    h.main.units,
    ...h.instruments.flatMap((i) => [
      i.ser_num,
      i.layout_num,
      i.model,
      i.num_chans,
      i.data_strt_chan,
      i.data_end_chan,
    ]),
  ];
}
/** Familiar typed getters over one finite recording cursor. Profile does not
 * consume rows;activity retains the whole batch. Concrete native .api methods
 * remain visible. Force/torque mappings declare stored semantics,never convert. */
export function amtiBsfDevice<
  const M extends AmtiBsfMapping,
  Input,
  C extends AmtiBsfDeviceConnection,
>(mapping: M, options: AmtiBsfDeviceOptions<Input, C>) {
  const selected = amtiObject(mapping, [
      "activity",
      "profile",
      "force",
      "torque",
    ]),
    o = amtiObject(options, ["connect"]);
  if (!Object.keys(selected).length || typeof o.connect !== "function")
    throw new AmtiError("input");
  for (const key of ["activity", "profile"])
    if (key in selected && selected[key] !== true) throw new AmtiError("input");
  const binds: Partial<Record<"force" | "torque", readonly AmtiBsfColumn[]>> =
    {};
  if ("force" in selected)
    binds.force = columns(selected.force, ["N", "kN", "lbf", "kgf"]);
  if ("torque" in selected)
    binds.torque = columns(selected.torque, [
      "N*m",
      "N*mm",
      "lbf*in",
      "lbf*ft",
    ]);
  if (
    binds.force?.some((f) => binds.torque?.some((t) => t.column === f.column))
  )
    throw new AmtiError("input");
  const states = new WeakMap<
    C,
    {
      header: AmtiBsfHeader;
      identity: readonly unknown[];
      source: AmtiBsfBatch["source"];
      nextRow: number;
    }
  >();
  const next = async (c: C) => {
    const s = states.get(c)!,
      r = await c.read();
    if (!r)
      throw new AmtiError(
        s.nextRow === s.header.sampleCount ? "closed" : "format",
      );
    const id = identity(r.header);
    if (
      id.length !== s.identity.length ||
      id.some((v, j) => !Object.is(v, s.identity[j])) ||
      ["targetUserId", "connectionId", "deviceId", "transport"].some(
        (k) =>
          r.source[k as keyof typeof r.source] !==
          s.source[k as keyof typeof s.source],
      ) ||
      !Number.isSafeInteger(r.rows) ||
      r.rows < 1 ||
      r.rows > 4096 ||
      r.rowStart !== s.nextRow ||
      s.nextRow + r.rows > s.header.sampleCount ||
      r.done !== (s.nextRow + r.rows === s.header.sampleCount) ||
      !Array.isArray(r.shape) ||
      r.shape.length !== 2 ||
      r.shape[0] !== r.rows ||
      r.shape[1] !== s.header.channels ||
      !(r.values instanceof Float64Array) ||
      !(r.values.buffer instanceof ArrayBuffer) ||
      r.values.buffer.byteLength > 16777216 ||
      r.values.length !== r.rows * s.header.channels ||
      !(r.finite instanceof Uint8Array) ||
      !(r.finite.buffer instanceof ArrayBuffer) ||
      r.finite.buffer.byteLength > 16777216 ||
      r.finite.length !== r.values.length ||
      !(r.raw instanceof Uint8Array) ||
      !(r.raw.buffer instanceof ArrayBuffer) ||
      r.raw.buffer.byteLength > 16777216 ||
      r.raw.length !== r.values.length * 8
    )
      throw new AmtiError("format");
    s.nextRow += r.rows;
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((key) => [
      key,
      key === "profile"
        ? {
            read: async (c: C) => states.get(c)!.header,
            select: (h: AmtiBsfHeader) => h,
          }
        : {
            read: next,
            select: (r: AmtiBsfBatch) =>
              key === "activity"
                ? r
                : {
                    source: r.source,
                    header: r.header,
                    rowStart: r.rowStart,
                    rows: r.rows,
                    stride: r.header.channels,
                    values: r.values,
                    finite: r.finite,
                    channels: binds[key as "force" | "torque"]!,
                    done: r.done,
                  },
          },
    ]),
  ) as unknown as AmtiBsfRoutes<C, M>;
  return pullDevice<
    Input,
    C,
    AmtiBsfBatch | AmtiBsfHeader,
    AmtiBsfRoutes<C, M>
  >({
    id: "amti-bsf105",
    transport: "file",
    connect: o.connect as AmtiBsfDeviceOptions<Input, C>["connect"],
    routes,
    validate: (c) => {
      const h = validateAmtiBsfHeader(c.metadata());
      if (
        h.profile !== "bsf105-968-948-le" ||
        h.version !== 105 ||
        !Number.isSafeInteger(h.channels) ||
        h.channels < 1 ||
        h.channels > 2048 ||
        !Number.isSafeInteger(h.sampleCount) ||
        h.sampleCount < 0 ||
        h.sampleCount > 10000000 ||
        h.instruments.reduce((n, i) => n + i.num_chans, 0) !== h.channels
      )
        throw new AmtiError("format");
      for (const b of [...(binds.force ?? []), ...(binds.torque ?? [])])
        if (b.column >= h.channels) throw new AmtiError("input");
      states.set(c, {
        header: h,
        identity: Object.freeze(identity(h)),
        source: createSource(c.source),
        nextRow: 0,
      });
    },
    isDone: (r) => "done" in r && r.done,
  });
}
