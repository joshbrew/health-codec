import { fixture, info } from "./viatom.mjs";
import { fileFixture } from "./viatom-files.mjs";
/** Independent synthetic OxyII byte peer;model selection is separate from wire payloads. */
export function oxy2ModelPeer({
  model = "O2MP",
  files = false,
  ...options
} = {}) {
  const p = files ? fileFixture("oxy2", options) : fixture("oxy2", options),
    { family, expectedSerial, waveform, ...base } = p.options;
  return {
    ...p,
    options: {
      ...base,
      model,
      profile: "oxy2-models-sdk139",
      expectedInfoPayload: info("oxy2"),
    },
  };
}
