import { neuroelectricsNedfFileDevice } from "health-codec-node/neuroelectrics/nedf";
const path = new URL(import.meta.url).searchParams.get("path");
export function createDevices(context) {
  return {
    board: {
      setup: {},
      device: neuroelectricsNedfFileDevice({
        path,
        source: context.source("board", "file"),
        accelerometer: true,
        parser: { batchSamples: 5 },
      }),
    },
  };
}
