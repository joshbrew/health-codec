import { pullDevice } from "../../api/pull.js";
import { HealthImportError as E } from "../../files/binary.js";
import { channelOptions, fields } from "./channel-codec.js";
import { connectTelemedChannel } from "./channel-reader.js";
import type {
  TelemedChannelDeviceOptions,
  TelemedChannelInput,
  TelemedChannelReading,
  TelemedChannelRecording,
} from "./channel-types.js";
/** Familiar start(typed selection)/getImaging/getProfile and finite streams. Concrete native readFrame/seek/source tools
 * remain on .api.connection(). No SDK/device/transport selection is inferred from user setup. */
export function telemedChannelDevice<Input, P extends TelemedChannelInput>(
  input: TelemedChannelDeviceOptions<Input, P>,
) {
  const c = fields(input, [
    "open",
    "maxFileBytes",
    "maxFrameBytes",
    "maxHeaderBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs",
  ]);
  if (typeof c.open !== "function") throw new E("input");
  const { open, ...values } = c,
    { signal: _, ...limits } = channelOptions(values),
    options = { ...limits, open } as TelemedChannelDeviceOptions<Input, P>;
  return pullDevice({
    id: "telemed-channel-file",
    transport: "file",
    connect: (setup: Input, signal: AbortSignal) =>
      connectTelemedChannel(setup, options, signal),
    isDone: (r: TelemedChannelReading) => r.done,
    routes: {
      imaging: {
        read: (c: TelemedChannelRecording<P>) => c.read(),
        select: (r: TelemedChannelReading) => r.frame,
      },
      profile: {
        read: async (
          c: TelemedChannelRecording<P>,
        ): Promise<TelemedChannelReading> => ({
          header: c.header,
          frame: null,
          done: true,
        }),
        select: (r: TelemedChannelReading) => r.header,
      },
    },
  });
}
