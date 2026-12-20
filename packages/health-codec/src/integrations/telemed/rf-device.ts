import { pullDevice } from "../../api/pull.js";
import { HealthImportError as E } from "../../files/binary.js";
import { fields } from "./channel-codec.js";
import { rfOptions, rfOptionKeys } from "./rf-codec.js";
import { connectTelemedRf } from "./rf-reader.js";
import type { TelemedChannelInput } from "./channel-types.js";
import type {
  TelemedRfDeviceOptions,
  TelemedRfRecording,
  TelemedRfReading,
} from "./rf-types.js";
/** Familiar finite imaging/profile access for changing RF/IQ records. Host-selected format/clock label cannot
 * be replaced by read requests. Native seek/positional scans and concrete source tools remain on .api.connection(). */
export function telemedRfDevice<Input, P extends TelemedChannelInput>(
  input: TelemedRfDeviceOptions<Input, P>,
) {
  const c = fields(input, [
    "open",
    ...rfOptionKeys.filter((k) => k !== "signal"),
  ]);
  if (typeof c.open !== "function") throw new E("input");
  const { open, ...values } = c,
    { signal: _, ...limits } = rfOptions(values),
    options = { ...limits, open } as TelemedRfDeviceOptions<Input, P>;
  return pullDevice({
    id: "telemed-rf-file",
    transport: "file",
    connect: (setup: Input, signal: AbortSignal) =>
      connectTelemedRf(setup, options, signal),
    isDone: (r: TelemedRfReading) => r.done,
    routes: {
      imaging: {
        read: (c: TelemedRfRecording<P>) => c.read(),
        select: (r: TelemedRfReading) => r.frame,
      },
      profile: {
        read: async (c: TelemedRfRecording<P>): Promise<TelemedRfReading> => ({
          header: c.header,
          frame: null,
          done: true,
        }),
        select: (r: TelemedRfReading) => r.header,
      },
    },
  });
}
