import { fixture, info } from "./viatom.mjs";
import { fileFixture } from "./viatom-files.mjs";
export const oxyModelPins = () => ({
  SN: "SYNTHETIC",
  SoftwareVer: "test",
  HardwareVer: "synthetic",
  BranchCode: "synthetic",
});
export const classicInfo = (extra) =>
  new TextEncoder().encode(
    JSON.stringify({
      ...JSON.parse(new TextDecoder().decode(info("oxy")).replace(/\0$/, "")),
      ...extra,
    }),
  );
/** Selected model association is independent of the synthetic shared wire mechanics. */
export function oxyModelPeer({
  model = "SleepU",
  files = false,
  ...options
} = {}) {
  const p = files ? fileFixture("oxy", options) : fixture("oxy", options),
    { family, expectedSerial, ...base } = p.options;
  return {
    ...p,
    options: {
      ...base,
      profile: "oxy-classic-models-sdk139",
      model,
      expectedInfo: oxyModelPins(),
      writePauseMs: 0,
    },
  };
}
