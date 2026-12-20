import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomMd1000,
  viatomMd1000Device,
  type ViatomMd1000Options,
  type ViatomMd1000Metadata,
  type ViatomAd5Frame,
  type ViatomAd5ControlReceipt,
} from "../dist/local/viatom/md1000.js";
declare const options: ViatomMd1000Options;
const d = createHealthApi({
  meter: viatomMd1000Device(
    { heartRate: true, events: true, profile: true },
    options,
  ),
}).device("meter");
await d.start({});
const p = await d.getProfile();
if (p.status === "ok") {
  const model: "MD1000AF4" = p.data.profile.model,
    id: 12 = p.data.profile.sdkModelId,
    profile: "md1000af4-sdk139" = p.data.profile.profile;
  void [model, id, profile];
}
const hr = await d.getHeartRate();
if (hr.status === "ok") {
  const values: Uint8Array = hr.data.heartRate.values,
    channels: readonly ["hr1", "hr2"] = hr.data.heartRate.channels,
    unit: "native-hr-byte" = hr.data.heartRate.unit,
    serial: string | null = hr.data.heartRate.parameters.serial;
  void [values, channels, unit, serial];
  if (hr.raw.kind === "ad5-data") {
    const f: ViatomAd5Frame = hr.raw.frame;
    void f;
  }
}
const native = d.api.connection(),
  metadata: ViatomMd1000Metadata = native.metadata(),
  id: 12 = metadata.sdkModelId,
  receipt: ViatomAd5ControlReceipt = await native.stopRealtime(),
  ack: "transport-write-only" = receipt.acknowledgement;
void [id, ack];
const direct = createViatomMd1000(options),
  directId: 12 = direct.metadata().sdkModelId;
void directId;
// @ts-expect-error SDK50 profile does not select MD1000.
createViatomMd1000({ ...options, profile: "vtm-ad5-sdk139" });
// @ts-expect-error Exact MD1000 native hint cannot become SDK50.
const wrong: 50 = native.metadata().sdkModelId;
// @ts-expect-error No undocumented audio/ultrasound getter.
d.getPpg();
// @ts-expect-error SDK info query is a stub.
native.getInfo();
// @ts-expect-error Canonical native property only.
d.specific;
