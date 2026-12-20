import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import { createViatomFixedFrameDecoder } from "../fixed-frame.js";
import type { ViatomVcominFrame, ViatomVcominData } from "./types.js";
/** Exact reviewed SDK21 report size/header;shared bounded framer with separate AD5 policy. */
export function createViatomVcominDecoder() {
  return createViatomFixedFrameDecoder<ViatomVcominFrame>(
    5,
    [85, 170],
    (raw) => ({
      family: "vcomin",
      command: raw[2],
      raw,
      payload: raw.slice(2),
      integrity: "header-only-no-checksum",
    }),
  );
}
/** Preserve every field,including the HR byte the SDK reads/logs but does not publish. */
export function decodeViatomVcominData(
  frame: ViatomVcominFrame,
): ViatomVcominData {
  if (
    !frame ||
    frame.family !== "vcomin" ||
    frame.integrity !== "header-only-no-checksum"
  )
    throw new ViatomError("input");
  const raw = viatomBytes(frame.raw, 5, 5);
  if (raw[0] !== 85 || raw[1] !== 170 || frame.command !== raw[2])
    throw new ViatomError("format");
  return {
    kind: "heart-rate",
    raw,
    command: raw[2],
    hr1Raw: raw[3],
    hr2Raw: raw[4],
  };
}
