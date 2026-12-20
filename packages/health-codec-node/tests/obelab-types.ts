import { createHealthApi } from "health-codec/api";
import { nirsitDevice } from "health-codec-node/obelab";
const d = createHealthApi({
  head: nirsitDevice({
    uid: "observed",
    model: "nirsit-lite-kids",
    channels: [
      {
        key: "channel:0",
        quantity: "intensity",
        unit: "counts",
        physicalChannel: 1,
        wavelengthNm: 780,
      },
    ],
  }),
}).device("head");
const r = await d.getNirs();
if (r.status === "ok") {
  const model: "nirsit-lite-kids" = r.data.nirs.nirs.config.model;
  const quantity: "intensity" = r.data.nirs.channels[0].nirs.quantity;
  void [model, quantity];
}
d.api.connection().clockCorrection();
// @ts-expect-error No unimplemented proprietary calibration control.
d.api.connection().calibrateSensor();
