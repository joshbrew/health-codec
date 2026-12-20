import { fileFixture, nativeName } from "./viatom-files.mjs";
import { gattFixture } from "./viatom.mjs";
import { monitorPayload } from "./viatom-monitor.mjs";
export { nativeName };
export const monitorFile = Uint8Array.from(
  { length: 137 },
  (_, i) => (i * 19 + 5) & 255,
);
export const monitorOptions = (family) => ({
  family,
  expectedBranch: "SYNTH001",
  expectedFirmware: [1, 0, 5, 0],
  decode: {
    wave: {
      codec: "delta8-mask16-v1",
      ...(family === "lepod" ? { expectedCompressionType: 3 } : {}),
      calibration: "native-counts",
    },
  },
});
const respondFor = (family, payload, custom) => (r) => {
  const reply = custom?.(r);
  if (reply !== undefined) return reply;
  if (r.command === (family === "er3" ? 6 : 3)) return payload;
  if (r.command === 9) return Uint8Array.of(0xa5, 0x7f, 9, 11);
  if (r.command === 0) return Uint8Array.of(0x78, 0x56, 0x34, 0xf2);
};
export function monitorSessionFixture(
  family = "er3",
  { payload = monitorPayload(family), respond, ...other } = {},
) {
  const f = fileFixture("oxy2", {
      bytes: monitorFile,
      ...other,
      respond: respondFor(family, payload, respond),
    }),
    { fileAccess, ...options } = f.options;
  return { ...f, options: { ...options, ...monitorOptions(family) } };
}
export function monitorGattFixture(family, protocol, options = {}) {
  const f = gattFixture("oxy2", protocol, {
    ...options,
    respond: respondFor(family, monitorPayload(family), options.respond),
  });
  return { ...f, options: { ...f.options, ...monitorOptions(family) } };
}
