import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import type {
  ViatomMonitorFamily,
  ViatomMonitorDecodeOptions,
} from "./monitor-types.js";
/** Internal shared pre-I/O policy validation and snapshot. Packet-specific lead/nibble matching stays in the codec. */
export function snapshotMonitorPolicy<F extends ViatomMonitorFamily>(
  family: F,
  options: ViatomMonitorDecodeOptions<F> = {},
): ViatomMonitorDecodeOptions<F> {
  if (
    !["er3", "lepod"].includes(family) ||
    !options ||
    typeof options !== "object"
  )
    throw new ViatomError("input");
  const wave = options.wave ?? "preserve";
  if (wave === "preserve") return { wave };
  if (!wave || typeof wave !== "object" || wave.codec !== "delta8-mask16-v1")
    throw new ViatomError("input");
  if (family === "lepod") {
    if (wave.expectedCompressionType === undefined)
      throw new ViatomError("input");
    viatomBound(wave.expectedCompressionType, 0, 15);
  } else if (wave.expectedCompressionType !== undefined)
    throw new ViatomError("input");
  const maxFrames = viatomBound(wave.maxFrames ?? 4096, 1, 65536),
    calibration = wave.calibration ?? "native-counts";
  if (
    !["native-counts", "documented-0.00244", "sdk-0.00244140625"].includes(
      calibration,
    )
  )
    throw new ViatomError("input");
  return {
    wave: {
      codec: wave.codec,
      maxFrames,
      calibration,
      ...(family === "lepod"
        ? { expectedCompressionType: wave.expectedCompressionType }
        : {}),
    },
  } as ViatomMonitorDecodeOptions<F>;
}
