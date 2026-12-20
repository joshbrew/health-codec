import { mindrayAseriesDevice } from "health-codec-node/mindray-a-series";
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    feed: {
      device: mindrayAseriesDevice(),
      setup: {
        endpoint: { security: "plain", host: "127.0.0.1", port },
        codec: { profile: "a-series-dsp-03.03.00" },
      },
    },
  };
}
