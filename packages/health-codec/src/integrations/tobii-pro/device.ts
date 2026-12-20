import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import {
  TobiiProError,
  type TobiiProConnection,
  type TobiiProStream,
  type TobiiProBatch,
  type TobiiProMetadata,
  type TobiiProPupil,
  type TobiiProSourceOptions,
} from "./types.js";
import {
  tobiiProSelection,
  snapshotTobiiProBatch,
  validateTobiiProMetadata,
} from "./codec.js";
type Metric<S extends readonly TobiiProStream[]> =
  | "profile"
  | (Extract<S[number], "gaze"> extends never ? never : "gaze" | "pupil")
  | (Extract<S[number], "eyeImages"> extends never ? never : "video")
  | (Exclude<S[number], "gaze" | "eyeImages"> extends never ? never : "events");
type Reading = TobiiProBatch | { readonly profile: TobiiProMetadata };
type Data<M, S extends readonly TobiiProStream[]> = M extends "profile"
  ? TobiiProMetadata
  : M extends "pupil"
    ? TobiiProPupil
    : M extends "gaze"
      ? TobiiProBatch<"gaze">
      : M extends "video"
        ? TobiiProBatch<"eyeImages">
        : TobiiProBatch<Exclude<S[number], "gaze" | "eyeImages">>;
export type TobiiProRoutes<S extends readonly TobiiProStream[], C> = {
  readonly [K in Metric<S>]: PullRoute<C, Reading> & {
    select(r: Reading): Data<K, S> | undefined;
  };
};
/** Generic handles over one exact serial/address and explicitly selected streams. Native methods stay on .api.connection().
 * Gaze/pupil share new native samples,not a replay cache. Events drain selected auxiliary streams round-robin without clock conversion.
 */
export function tobiiProSourceDevice<
  const S extends readonly TobiiProStream[],
  C extends TobiiProConnection,
>(options: TobiiProSourceOptions<C> & { readonly streams: S }) {
  const streams = tobiiProSelection(options.streams),
    source = createSource(options.source),
    serial = options.serial,
    address = options.address,
    connect = options.connect,
    sequence = new WeakMap<C, Map<string, number>>();
  if (
    source.transport !== "native" ||
    typeof serial !== "string" ||
    !serial.length ||
    typeof address !== "string" ||
    !address.length ||
    typeof connect !== "function"
  )
    throw new TobiiProError("input");
  const extras = streams.filter((s) => s !== "gaze" && s !== "eyeImages");
  let next = 0;
  const read = async (
    c: C,
    stream: TobiiProStream,
  ): Promise<TobiiProBatch | null> => {
    const r = await c.read(stream);
    if (r === null) return null;
    const b = snapshotTobiiProBatch(r, stream, source),
      last = sequence.get(c)!;
    if (b.records[0].sequence <= (last.get(stream) ?? -1))
      throw new TobiiProError("format");
    last.set(stream, b.records.at(-1)!.sequence);
    return b;
  };
  const routes: Record<string, PullRoute<C, Reading>> = {
    profile: {
      read: async (c) => ({
        profile: validateTobiiProMetadata(
          c.metadata(),
          serial,
          address,
          streams,
        ),
      }),
      select: (r) => ("profile" in r ? r.profile : undefined),
    },
  };
  if (streams.includes("gaze")) {
    routes.gaze = {
      read: (c) => read(c, "gaze"),
      select: (r) => ("stream" in r && r.stream === "gaze" ? r : undefined),
    };
    routes.pupil = {
      read: (c) => read(c, "gaze"),
      select: (r) => {
        if (!("stream" in r) || r.stream !== "gaze") return;
        const b = r as TobiiProBatch<"gaze">;
        return {
          source: b.source,
          unit: "mm",
          clock: b.clock,
          records: b.records.map(({ sequence, data: d }) => ({
            sequence,
            deviceTime: d.device_time_stamp,
            systemTime: d.system_time_stamp,
            left: d.left_pupil_diameter,
            right: d.right_pupil_diameter,
            leftValidity: d.left_pupil_validity,
            rightValidity: d.right_pupil_validity,
          })),
        } satisfies TobiiProPupil;
      },
    };
  }
  if (streams.includes("eyeImages"))
    routes.video = {
      read: (c) => read(c, "eyeImages"),
      select: (r) =>
        "stream" in r && r.stream === "eyeImages" ? r : undefined,
    };
  if (extras.length)
    routes.events = {
      read: async (c) => {
        for (let i = 0; i < extras.length; i++) {
          const r = await read(c, extras[next++ % extras.length]);
          if (r) return r;
        }
        return null;
      },
      select: (r) => ("stream" in r ? r : undefined),
    };
  return pullDevice<Record<string, never>, C, Reading, TobiiProRoutes<S, C>>({
    id: "tobii-pro:" + serial,
    transport: "native",
    routes: routes as TobiiProRoutes<S, C>,
    connect: async (input, signal) => {
      if (
        input !== undefined &&
        (!input ||
          typeof input !== "object" ||
          Array.isArray(input) ||
          Reflect.ownKeys(input).length)
      )
        throw new TobiiProError("input");
      return connect(signal);
    },
    validate: (c) => {
      if (
        Object.keys(source).some(
          (k) =>
            c.source[k as keyof typeof source] !==
            source[k as keyof typeof source],
        )
      )
        throw new TobiiProError("ownership");
      validateTobiiProMetadata(c.metadata(), serial, address, streams);
      sequence.set(c, new Map());
    },
  });
}
