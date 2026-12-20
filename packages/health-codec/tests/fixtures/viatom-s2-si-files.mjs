import { fileFixture } from "./viatom-files.mjs";
import { info, recording } from "./viatom.mjs";
import { oxyModelPins } from "./viatom-oxy-models.mjs";
import { s3StoredFile, s3StoredPolicy } from "./viatom-s3-recording.mjs";
export const s2SleepPolicy = (layout = "trailer88") => ({
  ...s3StoredPolicy(layout),
  profile: "oxy-s2-sleep-stored-sdk139",
});
export const s2ClassicPolicy = {
  profile: "oxy-s2-classic40-stored-sdk139",
  expectedVersion: 3,
};
export const siClassicPolicy = (model) => ({
  profile: "oxy-si-classic40-stored-sdk139",
  model,
  expectedVersion: 3,
});
export function s2FilePeer(
  wireFamily = "oxy2",
  layout = "trailer88",
  options = {},
) {
  const p = fileFixture(wireFamily, {
      bytes: wireFamily === "oxy" ? recording("oxy") : s3StoredFile(layout),
      ...options,
    }),
    { family, expectedSerial, waveform, ...base } = p.options;
  return {
    ...p,
    options: {
      ...base,
      profile: "oxy-s2-files-sdk139-plaintext",
      model: "BBSM S2",
      wireFamily,
      ...(wireFamily === "oxy"
        ? { expectedInfo: oxyModelPins(), writePauseMs: 0 }
        : { expectedInfoPayload: info("oxy2") }),
    },
  };
}
export function siFilePeer(model = "Si PO6", options = {}) {
  const p = s2FilePeer("oxy", "header80", options);
  return {
    ...p,
    options: { ...p.options, profile: "oxy-si-files-sdk139-plaintext", model },
  };
}
