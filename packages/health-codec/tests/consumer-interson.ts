import {
  decodeIntersonRf,
  type IntersonRfFrame,
} from "health-codec/local/interson";
declare const bytes: Uint8Array;
const frame = decodeIntersonRf(bytes, { format: "simpli-array-sdk2-rf" }),
  lines: 127 = frame.lines,
  shape: readonly [127, 2048] = frame.shape,
  values: Int16Array = frame.samples;
void [lines, shape, values];
declare const anyFrame: IntersonRfFrame;
if (anyFrame.format === "seemore-sdk1-rf") {
  const lines: 241 = anyFrame.lines;
  void lines;
}
// @ts-expect-error Passive snapshots contain no native acquisition clock.
frame.timestamp;
// @ts-expect-error RF callback decode is not a USB session.
frame.api.start();
// @ts-expect-error No implicit source/version detection.
decodeIntersonRf(bytes, { format: "auto" });
// @ts-expect-error Native callbacks contain RF,not a synthesized Q plane.
frame.q;
