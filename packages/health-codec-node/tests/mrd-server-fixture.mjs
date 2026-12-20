import { mrdFileDevice } from "health-codec-node/mrd";
/** Trusted local registration. A remote request cannot choose a path,SDK module or capture. */
export async function createDevices() {
  const path = new URL(import.meta.url).searchParams.get("path");
  if (!path) throw Error("Missing trusted test capture");
  return {
    mrd: {
      device: mrdFileDevice(),
      setup: { path, format: "binary" },
    },
  };
}
