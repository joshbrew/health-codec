import { pullDevice, type PullRoute } from "../../api/pull.js";
import {
  eyeLinkSource,
  snapshotEyeLinkBatch,
  snapshotEyeLinkProfile,
} from "./codec.js";
import {
  EyeLinkError,
  type EyeLinkBatch,
  type EyeLinkConnection,
  type EyeLinkProfile,
  type EyeLinkSourceOptions,
} from "./types.js";
type Reading = EyeLinkBatch | { readonly profile: EyeLinkProfile };
const samples = (r: Reading): EyeLinkBatch<"sample"> | undefined => {
  if (!("records" in r)) return;
  const records = r.records.filter((v) => v.kind === "sample");
  return records.length ? { ...r, records } : undefined;
};
/** Host-supplied ordered PyLink getter snapshots. One exclusive reader; no background polling/prefetch.
 * getGaze/getPupil consume new sample batches;getEvents consumes events/raw records. Other kinds stay
 * in the unchanged raw batch. Concurrent consumers reject; use one mixed native reader to retain all records.
 * .api.connection() retains the precise injected native type and its host-specific tools.
 */
export function eyeLinkSourceDevice<C extends EyeLinkConnection>(
  options: EyeLinkSourceOptions<C>,
) {
  const source = eyeLinkSource(options.source),
    address = options.address,
    connect = options.connect;
  if (
    typeof address !== "string" ||
    !address.length ||
    address.length > 2048 ||
    /[\x00-\x20\x7f]/.test(address) ||
    typeof connect !== "function"
  )
    throw new EyeLinkError("input");
  const sequences = new WeakMap<C, number>();
  const read = async (c: C): Promise<Reading | null> => {
    const value = await c.read();
    if (value === null) return null;
    const batch = snapshotEyeLinkBatch(value, source);
    if (batch.records[0].sequence <= sequences.get(c)!)
      throw new EyeLinkError("format");
    sequences.set(c, batch.records.at(-1)!.sequence);
    return batch;
  };
  const routes = {
    gaze: { read, select: samples },
    pupil: {
      read,
      select: (r: Reading) => {
        const b = samples(r);
        if (!b) return;
        return {
          source: b.source,
          clock: b.clock,
          unit: "native-arbitrary" as const,
          records: b.records.map((v) => ({
            sequence: v.sequence,
            time: v.data.getTime,
            left: v.data.getLeftEye?.getPupilSize ?? null,
            right: v.data.getRightEye?.getPupilSize ?? null,
            flags: v.data.getFlags,
            status: v.data.getStatus,
          })),
        };
      },
    },
    events: {
      read,
      select: (
        r: Reading,
      ):
        | EyeLinkBatch<
            Exclude<keyof typeof import("./schema.js").eyeLinkSchemas, "sample">
          >
        | undefined => {
        if (!("records" in r)) return;
        const records = r.records.filter((v) => v.kind !== "sample");
        return records.length ? { ...r, records } : undefined;
      },
    },
    profile: {
      read: async (c: C): Promise<Reading> => ({
        profile: snapshotEyeLinkProfile(c.metadata(), address),
      }),
      select: (r: Reading) => ("profile" in r ? r.profile : undefined),
    },
  } satisfies Record<string, PullRoute<C, Reading>>;
  return pullDevice<Record<string, never>, C, Reading, typeof routes>({
    id: "eyelink:" + address,
    transport: "native",
    routes,
    connect: (input, signal) => {
      if (
        input !== undefined &&
        (!input ||
          typeof input !== "object" ||
          Array.isArray(input) ||
          Reflect.ownKeys(input).length)
      )
        throw new EyeLinkError("input");
      return connect(signal);
    },
    validate: (c) => {
      const actual = eyeLinkSource(c.source);
      if (
        Object.keys(source).some(
          (k) =>
            source[k as keyof typeof source] !==
            actual[k as keyof typeof actual],
        )
      )
        throw new EyeLinkError("ownership");
      snapshotEyeLinkProfile(c.metadata(), address);
      sequences.set(c, -1);
    },
  });
}
