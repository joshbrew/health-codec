import { artinisSnirfDevice } from "health-codec-node/artinis/snirf";
import { nirxSnirfDevice } from "health-codec-node/nirx/snirf";
const family = new URL(import.meta.url).searchParams.get("family"),
  fileDevice = family === "nirx" ? nirxSnirfDevice : artinisSnirfDevice;
const path = new URL(import.meta.url).searchParams.get("path");
export function createDevices() {
  return {
    head: {
      setup: {},
      device: fileDevice({
        path,
        subject: "/nirs1",
        series: "/nirs1/data1",
        expected: {
          subjectId: "synthetic-nirs1",
          metaDataTags: { TimeUnit: "ms" },
        },
        batchRows: 3,
      }),
    },
  };
}
