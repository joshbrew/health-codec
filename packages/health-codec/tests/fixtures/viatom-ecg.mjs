import { fileFixture, nativeName } from "./viatom-files.mjs";
import { gattFixture } from "./viatom.mjs";
export { nativeName };
/** Entirely synthetic native125Hz ECG samples,including full signed range and0x7fff unavailable marker. */
export const counts = [-32768, -1234, -1, 0, 1, 1234, 32766, 32767];
export const opaqueRecording = Uint8Array.from(
  { length: 103 },
  (_, i) => (i * 17 + 9) & 255,
);
export function ecgPayload({
  samples = counts,
  hr = 0x1234,
  flags = 0xc5,
  battery = 85,
  duration = 0xfedcba98,
  run = 0x27,
} = {}) {
  const b = new Uint8Array(22 + samples.length * 2),
    d = new DataView(b.buffer);
  d.setUint16(0, hr, true);
  b[2] = flags;
  b[3] = battery;
  d.setUint32(4, duration, true);
  b[8] = run;
  for (let i = 9; i < 20; i++) b[i] = i + 100;
  d.setUint16(20, samples.length, true);
  samples.forEach((v, i) => d.setInt16(22 + i * 2, v, true));
  return b;
}
export function ecgFixture(
  family = "er1",
  { payload = ecgPayload(), respond, ...other } = {},
) {
  const f = fileFixture("oxy2", {
      bytes: opaqueRecording,
      ...other,
      respond: (r) => {
        const custom = respond?.(r);
        return custom !== undefined
          ? custom
          : r.command === 3
            ? payload
            : r.command === 0
              ? Uint8Array.of(1, 150, 170)
              : undefined;
      },
    }),
    { fileAccess, ...base } = f.options;
  return {
    ...f,
    options: {
      ...base,
      family,
      expectedBranch: "SYNTH001",
      expectedFirmware: [1, 0, 5, 0],
      calibration: "native-counts",
    },
  };
}
export function ecgGattFixture(family, protocol, options = {}) {
  const f = gattFixture("oxy2", protocol, {
    ...options,
    respond: (r) =>
      options.respond?.(r) ?? (r.command === 3 ? ecgPayload() : undefined),
  });
  return {
    ...f,
    options: { ...f.options, family, expectedBranch: "SYNTH001" },
  };
}
