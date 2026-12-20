import { pcdDevice } from "health-codec-node/ihe-pcd";
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    feed: {
      device: pcdDevice(),
      setup: { endpoint: { security: "plain", host: "127.0.0.1", port } },
    },
  };
}
