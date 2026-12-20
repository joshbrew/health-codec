import { kistlerDatDevice } from "health-codec-node/kistler";
export function createDevices(context) {
  return {
    plate: {
      device: kistlerDatDevice(
        {
          activity: true,
          profile: true,
          force: [{ channel: 4, unit: "lbf", axis: "z" }],
          torque: [{ channel: 5, unit: "lbf*in", axis: "x" }],
        },
        {
          path: new URL(import.meta.url).searchParams.get("path"),
          profile: "observed-dll1-planar-f32-le",
          source: context.source("plate", "file"),
          batchRows: 2,
        },
      ),
      setup: {},
    },
  };
}
