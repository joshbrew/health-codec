import { nirsitSnirfDevice } from "health-codec-node/obelab/snirf";
const path = new URL(import.meta.url).searchParams.get("path");
export function createDevices() {
  return {
    head: {
      setup: {},
      device: nirsitSnirfDevice({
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
