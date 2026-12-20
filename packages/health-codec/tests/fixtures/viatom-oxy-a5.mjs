import { fixture, info, recording } from "./viatom.mjs";
import { fileFixture } from "./viatom-files.mjs";
import { s3Parameters } from "./viatom-oxy-s3.mjs";
import { rawPpgPayload } from "./viatom-raw-ppg.mjs";
export const a5Config = () =>
  Uint8Array.of(0xf3, 88, 50, 120, 20, 21, 7, 8, 255, 128, 15, 3, 0xa7);
export function oxyA5Peer({
  model = "O2NCI",
  files = false,
  respond,
  ...options
} = {}) {
  const params = {
      ...options,
      ...(files ? { bytes: recording("oxy") } : {}),
      respond: (q) =>
        respond?.(q) ??
        (q.command === 0
          ? a5Config()
          : q.command === 2
            ? s3Parameters()
            : q.command === 5
              ? rawPpgPayload()
              : undefined),
    },
    p = files ? fileFixture("oxy2", params) : fixture("oxy2", params),
    { family, expectedSerial, waveform, ...base } = p.options;
  return {
    ...p,
    options: {
      ...base,
      profile: "oxy-a5-demand-sdk139-plaintext",
      model,
      expectedInfoPayload: info("oxy2"),
    },
  };
}
