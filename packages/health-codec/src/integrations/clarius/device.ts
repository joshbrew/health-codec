import { pullDevice } from "../../api/pull.js";
import type {
  ClariusRawDeviceOptions,
  ClariusRawKind,
  ClariusRawReading,
  ClariusRawRecording,
  ClariusRawInput,
} from "./types.js";
import { fields, rawOptions } from "./codec.js";
import { connectClariusRaw } from "./reader.js";
import { HealthImportError } from "../../files/binary.js";
/** start(typed host setup)→getImaging/getProfile→disconnect. Zero-frame files terminate explicitly.
 * .api.connection() retains seek/readFrame,raw header bytes and the selected range source.
 * Stream demand advances one frame;there is no replay timer,filtering or scan conversion. */
export function clariusRawDevice<
  Input,
  const K extends ClariusRawKind = "native",
  P extends ClariusRawInput = ClariusRawInput,
>(input: ClariusRawDeviceOptions<Input, K, P>) {
  const c = fields(input, [
    "open",
    "kind",
    "maxFileBytes",
    "maxFrameBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs",
  ]);
  if (typeof c.open !== "function") throw new HealthImportError("input");
  const { open, ...values } = c,
    parser = rawOptions(values),
    { signal: _, ...limits } = parser;
  const options = { ...limits, open } as ClariusRawDeviceOptions<Input, K, P>;
  return pullDevice({
    id: "clarius-raw",
    transport: "file",
    connect: (input: Input, signal: AbortSignal) =>
      connectClariusRaw(input, options, signal),
    isDone: (r: ClariusRawReading<K>) => r.done,
    routes: {
      imaging: {
        read: (c: ClariusRawRecording<K, P>) => c.read(),
        select: (r: ClariusRawReading<K>) => r.frame,
      },
      profile: {
        read: async (
          c: ClariusRawRecording<K, P>,
        ): Promise<ClariusRawReading<K>> => ({
          header: c.header,
          frame: null,
          done: true,
        }),
        select: (r: ClariusRawReading<K>) => r.header,
      },
    },
  });
}
