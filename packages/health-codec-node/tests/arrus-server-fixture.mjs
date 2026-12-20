import { arrusDevice } from "health-codec-node/arrus";
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    us: {
      device: arrusDevice(),
      setup: { endpoint: { security: "plain", host: "127.0.0.1", port } },
    },
  };
}
