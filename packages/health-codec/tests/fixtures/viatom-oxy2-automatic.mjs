import { s3Peer } from "./viatom-oxy-s3.mjs";
/** Independent A5 wire fixture;explicit model/protocol selection is separate from shared payload bytes. */
export function oxy2AutomaticPeer({ model = "O2MP", ...options } = {}) {
  const p = s3Peer(options);
  return {
    ...p,
    options: {
      ...p.options,
      profile: "oxy2-automatic-sdk139-plaintext",
      model,
    },
  };
}
