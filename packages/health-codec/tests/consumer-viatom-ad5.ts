import { createHealthApi } from "../dist/api/index.js";
import {
  viatomAd5Device,
  createViatomAd5,
  type ViatomAd5Options,
  type ViatomAd5ControlReceipt,
  type ViatomAd5Frame,
} from "../dist/local/viatom/ad5.js";
declare const options: ViatomAd5Options;
const d = createHealthApi({
  meter: viatomAd5Device(
    { heartRate: true, events: true, profile: true },
    options,
  ),
}).device("meter");
await d.start({});
const r = await d.getHeartRate();
if (r.status === "ok") {
  const values: Uint8Array = r.data.heartRate.values,
    channels: readonly ["hr1", "hr2"] = r.data.heartRate.channels,
    unit: "native-hr-byte" = r.data.heartRate.unit,
    serial: string | null = r.data.heartRate.parameters.serial;
  void [values, channels, unit, serial];
  if (r.raw.kind === "ad5-data") {
    const frame: ViatomAd5Frame = r.raw.frame;
    void frame;
  }
}
const native = d.api.connection(),
  control: ViatomAd5ControlReceipt = await native.startRealtime(),
  ack: "transport-write-only" = control.acknowledgement,
  model: 50 = native.metadata().sdkModelId;
void [ack, model];
// @ts-expect-error One canonical native API property.
d.specific;
// @ts-expect-error No raw optical/ultrasound stream inferred from HR bytes.
d.getPpg();
// @ts-expect-error SDK native info query is a stub.
native.getInfo();
// @ts-expect-error No device clock inferred.
native.metadata().deviceTime;
// @ts-expect-error Exact reviewed model profile only.
createViatomAd5({ ...options, profile: "fetal-auto" });
// @ts-expect-error No string serial pin replacing exact raw bytes.
createViatomAd5({ ...options, expectedSerial: "SYNTH001" });
