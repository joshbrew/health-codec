import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import { tekscanObject } from "./options.js";
import {
  TekscanError,
  type TekscanMovieConnection,
  type TekscanMovieReading,
  type TekscanMovieHeader,
} from "./types.js";
export type TekscanPressureUnit =
  | "PSI"
  | "psi"
  | "KPa"
  | "kPa"
  | "Pa"
  | "MPa"
  | "bar"
  | "mbar"
  | "N/cm2"
  | "N/cm²"
  | "N/mm2"
  | "N/mm²"
  | "mmHg";
/** Explicit physical-unit fence. Raw counts remain available through activity/native reads. */
export interface TekscanMovieMapping {
  readonly activity?: true;
  readonly profile?: true;
  readonly pressure?: { readonly unit: TekscanPressureUnit };
}
/** Concrete native close receipts may include forced worker cleanup. */
export type TekscanDeviceConnection = Omit<TekscanMovieConnection, "close"> & {
  close(): unknown;
};
export interface TekscanMovieDeviceOptions<
  Input,
  C extends TekscanDeviceConnection,
> {
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
export interface TekscanPressureReading {
  readonly source: TekscanMovieReading["source"];
  readonly header: TekscanMovieHeader;
  readonly frame: TekscanMovieReading["frame"];
  readonly unit: TekscanPressureUnit;
  readonly done: boolean;
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type TekscanMovieRoutes<C extends TekscanDeviceConnection, M> = {
  readonly [K in Keys<M>]: PullRoute<
    C,
    TekscanMovieReading | TekscanMovieHeader
  > & {
    read(
      c: C,
    ): Promise<K extends "profile" ? TekscanMovieHeader : TekscanMovieReading>;
    select(
      r: K extends "profile" ? TekscanMovieHeader : TekscanMovieReading,
    ): K extends "profile"
      ? TekscanMovieHeader
      : K extends "pressure"
        ? TekscanPressureReading
        : TekscanMovieReading;
  };
};
/** Familiar typed profile/activity/pressure handles over one existing native
 * reader. No prefetch/history/calibration/conversion; profile reads do not advance
 * frames. Returning an iterator leaves the connection open; disconnect owns close.
 * The concrete connector's native methods remain available on .api.connection(). */
export function tekscanMovieDevice<
  const M extends TekscanMovieMapping,
  Input,
  C extends TekscanDeviceConnection,
>(mapping: M, options: TekscanMovieDeviceOptions<Input, C>) {
  const selected = tekscanObject(mapping, ["activity", "profile", "pressure"]),
    o = tekscanObject(options, ["connect"]);
  if (typeof o.connect !== "function" || !Object.keys(selected).length)
    throw new TekscanError("input");
  for (const k of ["activity", "profile"])
    if (k in selected && selected[k] !== true) throw new TekscanError("input");
  let unit: TekscanPressureUnit | undefined;
  if ("pressure" in selected) {
    const p = tekscanObject(selected.pressure, ["unit"]);
    if (
      ![
        "PSI",
        "psi",
        "KPa",
        "kPa",
        "Pa",
        "MPa",
        "bar",
        "mbar",
        "N/cm2",
        "N/cm²",
        "N/mm2",
        "N/mm²",
        "mmHg",
      ].includes(p.unit as string)
    )
      throw new TekscanError("input");
    unit = p.unit as TekscanPressureUnit;
  }
  const identityFields = [
    "format",
    "version",
    "hardware",
    "sensorType",
    "rows",
    "columns",
    "unit",
    "startFrame",
    "endFrame",
    "secondsPerFrame",
  ] as const;
  const states = new WeakMap<
    C,
    {
      header: TekscanMovieHeader;
      identity: readonly unknown[];
      source: TekscanMovieReading["source"];
    }
  >();
  const next = async (c: C) => {
    const r = await c.read(),
      s = states.get(c);
    if (!r || !s) throw new TekscanError("closed");
    if (
      ["targetUserId", "connectionId", "deviceId", "transport"].some(
        (k) =>
          r.source[k as keyof typeof r.source] !==
          s.source[k as keyof typeof s.source],
      ) ||
      identityFields.some((key, i) => r.header[key] !== s.identity[i])
    )
      throw new TekscanError("format");
    const f = r.frame;
    if (
      !Array.isArray(f.shape) ||
      f.shape.length !== 2 ||
      f.shape[0] !== s.header.rows ||
      f.shape[1] !== s.header.columns ||
      !Array.isArray(f.cells) ||
      f.cells.length !== s.header.rows * s.header.columns ||
      !Number.isSafeInteger(f.number) ||
      f.number < s.header.startFrame ||
      f.number > s.header.endFrame ||
      typeof r.done !== "boolean"
    )
      throw new TekscanError("format");
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      k === "profile"
        ? {
            read: async (c: C) => states.get(c)!.header,
            select: (h: TekscanMovieHeader) => h,
          }
        : {
            read: next,
            select: (r: TekscanMovieReading) =>
              k === "activity"
                ? r
                : {
                    source: r.source,
                    header: r.header,
                    frame: r.frame,
                    unit: unit!,
                    done: r.done,
                  },
          },
    ]),
  ) as unknown as TekscanMovieRoutes<C, M>;
  return pullDevice<
    Input,
    C,
    TekscanMovieReading | TekscanMovieHeader,
    TekscanMovieRoutes<C, M>
  >({
    id: "tekscan-movie",
    transport: "file",
    connect: o.connect as TekscanMovieDeviceOptions<Input, C>["connect"],
    routes,
    validate: (c) => {
      const h = c.metadata();
      if (unit !== undefined && h.unit !== unit)
        throw new TekscanError("format");
      states.set(c, {
        header: h,
        identity: Object.freeze(identityFields.map((key) => h[key])),
        source: createSource(c.source),
      });
    },
    isDone: (r) => "done" in r && r.done,
  });
}
