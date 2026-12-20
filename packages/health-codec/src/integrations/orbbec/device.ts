import { pullDevice, type PullRoute } from "../../api/pull.js";
import {
  orbbecSource,
  orbbecSelections,
  validateOrbbecBatch,
  validateOrbbecDescriptor,
} from "./codec.js";
import {
  OrbbecError,
  type OrbbecSelection,
  type OrbbecConnection,
  type OrbbecDescriptor,
  type OrbbecBatch,
  type OrbbecRecord,
} from "./types.js";
type Metric<S extends readonly OrbbecSelection[]> =
  | "profile"
  | "events"
  | (Extract<S[number]["stream"], "depth"> extends never ? never : "imaging")
  | (Extract<
      S[number]["stream"],
      | "color"
      | "colorLeft"
      | "colorRight"
      | "infrared"
      | "infraredLeft"
      | "infraredRight"
    > extends never
      ? never
      : "video")
  | (Extract<S[number]["stream"], "accel"> extends never
      ? never
      : "accelerometer")
  | (Extract<S[number]["stream"], "gyro"> extends never ? never : "gyroscope");
type Reading = OrbbecBatch | { readonly profile: OrbbecDescriptor };
type Selected<K> = K extends "profile"
  ? OrbbecDescriptor
  : OrbbecBatch<
      Extract<
        OrbbecRecord,
        K extends "events"
          ? { kind: "state" | "playback" }
          : K extends "imaging"
            ? { stream: "depth" }
            : K extends "accelerometer"
              ? { stream: "accel" }
              : K extends "gyroscope"
                ? { stream: "gyro" }
                : {
                    kind: "video";
                    stream:
                      | "color"
                      | "colorLeft"
                      | "colorRight"
                      | "infrared"
                      | "infraredLeft"
                      | "infraredRight";
                  }
      >
    >;
export type OrbbecRoutes<S extends readonly OrbbecSelection[], C> = {
  readonly [K in Metric<S>]: PullRoute<C, Reading> & {
    select(r: Reading): Selected<K> | undefined;
  };
};
/** One ordered exclusive cursor for mixed native records. No prefetch,unit conversion,syncer or replay cache.
 * Byte payloads are borrowed immutable owned buffers;raw retains nonmatching frames/notifications from a delivered batch.
 */
export function orbbecSourceDevice<
  const S extends readonly OrbbecSelection[],
  C extends OrbbecConnection,
>(options: {
  readonly source: C["source"];
  readonly serial: string;
  readonly streams: S;
  readonly connect: (signal: AbortSignal) => C | Promise<C>;
}) {
  const source = orbbecSource(options.source),
    serial = options.serial,
    streams = orbbecSelections(options.streams),
    connect = options.connect,
    last = new WeakMap<C, number>();
  if (
    typeof serial !== "string" ||
    !serial.length ||
    serial.length > 256 ||
    typeof connect !== "function"
  )
    throw new OrbbecError("input");
  const read = async (c: C): Promise<Reading | null> => {
    const value = await c.read();
    if (value === null) return null;
    const batch = validateOrbbecBatch(value, source, streams, 67108864);
    if (batch.records[0].sequence <= last.get(c)!)
      throw new OrbbecError("format");
    last.set(c, batch.records.at(-1)!.sequence);
    return batch;
  };
  const routes: Record<string, PullRoute<C, Reading>> = {
    profile: {
      read: async (c) => ({
        profile: validateOrbbecDescriptor(c.metadata(), serial, streams),
      }),
      select: (r) => ("profile" in r ? r.profile : undefined),
    },
  };
  for (const [metric, stream] of [
    ["imaging", "depth"],
    ["video", "video"],
    ["accelerometer", "accel"],
    ["gyroscope", "gyro"],
    ["events", "state"],
  ]) {
    if (
      metric !== "events" &&
      !streams.some((s) =>
        stream === "video"
          ? [
              "color",
              "colorLeft",
              "colorRight",
              "infrared",
              "infraredLeft",
              "infraredRight",
            ].includes(s.stream)
          : s.stream === stream,
      )
    )
      continue;
    routes[metric] = {
      read,
      select: (r) => {
        if (!("records" in r)) return;
        const records = r.records.filter((r) =>
          stream === "state"
            ? r.kind === "state" || r.kind === "playback"
            : r.kind !== "state" &&
              r.kind !== "playback" &&
              (stream === "video"
                ? [
                    "color",
                    "colorLeft",
                    "colorRight",
                    "infrared",
                    "infraredLeft",
                    "infraredRight",
                  ].includes(r.stream)
                : r.stream === stream),
        );
        return records.length ? { source: r.source, records } : undefined;
      },
    };
  }
  return pullDevice<Record<string, never>, C, Reading, OrbbecRoutes<S, C>>({
    id: "orbbec:" + serial,
    transport: "native",
    routes: routes as OrbbecRoutes<S, C>,
    connect: (input, signal) => {
      if (
        input !== undefined &&
        (!input ||
          typeof input !== "object" ||
          Array.isArray(input) ||
          Reflect.ownKeys(input).length)
      )
        throw new OrbbecError("input");
      return connect(signal);
    },
    validate: (c) => {
      const actual = orbbecSource(c.source);
      if (
        Object.keys(source).some(
          (k) =>
            source[k as keyof typeof source] !==
            actual[k as keyof typeof actual],
        )
      )
        throw new OrbbecError("ownership");
      validateOrbbecDescriptor(c.metadata(), serial, streams);
      last.set(c, -1);
    },
  });
}
