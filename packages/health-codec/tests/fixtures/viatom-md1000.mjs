import { ad5Peer } from "./viatom-ad5.mjs";
/** SDK12 uses the same source wire contract as SDK50,with a separate MD1000 policy/duplex transport. Synthetic only. */
export function md1000Peer() {
  const p = ad5Peer();
  return {
    ...p,
    options: {
      ...p.options,
      profile: "md1000af4-sdk139",
      source: { ...p.options.source, connectionId: "md1000-fixture" },
    },
  };
}
