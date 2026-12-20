import { s3Peer } from "./viatom-oxy-s3.mjs";
/** Independent model selection;shared synthetic A5 wire mechanism is not a firmware compatibility claim. */
export function s2Peer(options = {}) {
  const p = s3Peer(options);
  return {
    ...p,
    options: {
      ...p.options,
      profile: "oxy-s2-sdk139-plaintext",
      model: "BBSM S2",
    },
  };
}
