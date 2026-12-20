import { pullDevice, type PullRoute } from "../../api/pull.js";
import {
  realSenseSource,
  realSenseSelections,
  validateRealSenseBatch,
  validateRealSenseDescriptor,
} from "./codec.js";
import {
  RealSenseError,
  type RealSenseSelection,
  type RealSenseConnection,
  type RealSenseDescriptor,
  type RealSenseBatch,
  type RealSenseRecord,
} from "./types.js";
type Metric<S extends readonly RealSenseSelection[]> =
  | "profile"
  | "events"
  | (Extract<S[number]["stream"], "depth"> extends never ? never : "imaging")
  | (Extract<S[number]["stream"], "color" | "infrared"> extends never
      ? never
      : "video")
  | (Extract<S[number]["stream"], "accel"> extends never
      ? never
      : "accelerometer")
  | (Extract<S[number]["stream"], "gyro"> extends never ? never : "gyroscope");
type Reading = RealSenseBatch | { readonly profile: RealSenseDescriptor };
type Selected<K> = K extends "profile"
  ? RealSenseDescriptor
  : RealSenseBatch<
      Extract<
        RealSenseRecord,
        K extends "events"
          ? { kind: "notification" }
          : K extends "imaging"
            ? { stream: "depth" }
            : K extends "accelerometer"
              ? { stream: "accel" }
              : K extends "gyroscope"
                ? { stream: "gyro" }
                : { kind: "video"; stream: "color" | "infrared" }
      >
    >;
export type RealSenseRoutes<S extends readonly RealSenseSelection[], C> = {
  readonly [K in Metric<S>]: PullRoute<C, Reading> & {
    select(r: Reading): Selected<K> | undefined;
  };
};
/** One ordered exclusive cursor for mixed native records. No prefetch,unit conversion,syncer or replay cache.
 * Byte payloads are borrowed immutable owned buffers;raw retains nonmatching frames/notifications from a delivered batch.
 */
export function realSenseSourceDevice<
  const S extends readonly RealSenseSelection[],
  C extends RealSenseConnection,
>(options: {
  readonly source: C["source"];
  readonly serial: string;
  readonly streams: S;
  readonly connect: (signal: AbortSignal) => C | Promise<C>;
}) {
  const source = realSenseSource(options.source),
    serial = options.serial,
    streams = realSenseSelections(options.streams),
    connect = options.connect,
    last = new WeakMap<C, number>();
  if (
    typeof serial !== "string" ||
    !serial.length ||
    serial.length > 256 ||
    typeof connect !== "function"
  )
    throw new RealSenseError("input");
  const read = async (c: C): Promise<Reading | null> => {
    const value = await c.read();
    if (value === null) return null;
    const batch = validateRealSenseBatch(value, source, streams, 67108864);
    if (batch.records[0].sequence <= last.get(c)!)
      throw new RealSenseError("format");
    last.set(c, batch.records.at(-1)!.sequence);
    return batch;
  };
  const routes: Record<string, PullRoute<C, Reading>> = {
    profile: {
      read: async (c) => ({
        profile: validateRealSenseDescriptor(c.metadata(), serial, streams),
      }),
      select: (r) => ("profile" in r ? r.profile : undefined),
    },
  };
  for (const [metric, stream] of [
    ["imaging", "depth"],
    ["video", "video"],
    ["accelerometer", "accel"],
    ["gyroscope", "gyro"],
    ["events", "notification"],
  ]) {
    if (
      metric !== "events" &&
      !streams.some((s) =>
        stream === "video"
          ? ["color", "infrared"].includes(s.stream)
          : s.stream === stream,
      )
    )
      continue;
    routes[metric] = {
      read,
      select: (r) => {
        if (!("records" in r)) return;
        const records = r.records.filter((r) =>
          stream === "notification"
            ? r.kind === "notification"
            : r.kind !== "notification" &&
              (stream === "video"
                ? ["color", "infrared"].includes(r.stream)
                : r.stream === stream),
        );
        return records.length ? { source: r.source, records } : undefined;
      },
    };
  }
  return pullDevice<Record<string, never>, C, Reading, RealSenseRoutes<S, C>>({
    id: "realsense:" + serial,
    transport: "native",
    routes: routes as RealSenseRoutes<S, C>,
    connect: (input, signal) => {
      if (
        input !== undefined &&
        (!input ||
          typeof input !== "object" ||
          Array.isArray(input) ||
          Reflect.ownKeys(input).length)
      )
        throw new RealSenseError("input");
      return connect(signal);
    },
    validate: (c) => {
      const actual = realSenseSource(c.source);
      if (
        Object.keys(source).some(
          (k) =>
            source[k as keyof typeof source] !==
            actual[k as keyof typeof actual],
        )
      )
        throw new RealSenseError("ownership");
      validateRealSenseDescriptor(c.metadata(), serial, streams);
      last.set(c, -1);
    },
  });
}
