import { createNoninDecoder } from "./codec.js";
import { openByteSession } from "../../local/byte-session.js";
import { NoninError } from "./types.js";
import type { NoninFormat, NoninOptions, NoninConnection } from "./types.js";
/** Read-only OEM III Rev J acquisition. Host selects native UART mode. Shared owner/lifecycle also fences other Nonin routes. */
export async function connectNonin<const F extends NoninFormat>(
  input: NoninOptions<F>,
): Promise<NoninConnection<F>> {
  const options = { ...input };
  return openByteSession(
    options,
    createNoninDecoder(options.format, { corruption: options.corruption }),
    (packet, meta) => ({
      ...meta,
      packet,
      clock: "host-receipt-no-device-clock" as const,
      lossDetection:
        options.format === 1
          ? ("framing-only" as const)
          : ("checksum-and-framing-only-no-sample-counter" as const),
    }),
    125,
    NoninError,
  );
}
