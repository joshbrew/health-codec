import { amtiBsfDevice } from "health-codec-node/amti";
export function createDevices(context) {
  return {
    plate: {
      device: amtiBsfDevice(
        {
          activity: true,
          profile: true,
          force: [{ column: 4, unit: "lbf", axis: "z" }],
          torque: [{ column: 5, unit: "lbf*in", axis: "x" }],
        },
        {
          path: new URL(import.meta.url).searchParams.get("path"),
          profile: "bsf105-968-948-le",
          source: context.source("plate", "file"),
          batchRows: 2,
        },
      ),
      setup: {},
    },
  };
}
