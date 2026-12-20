import { oxyModelPeer } from "./viatom-oxy-models.mjs";
/** Independent radio selection;the canonical synthetic classic peer supplies original wire frames/files. */
export function fe60Peer(options = {}) {
  const p = oxyModelPeer(options);
  return {
    ...p,
    options: { ...p.options, profile: "oxy-classic-fe60-sdk139" },
  };
}
