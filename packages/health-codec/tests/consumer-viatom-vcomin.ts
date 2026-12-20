import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomVcomin,
  viatomVcominDevice,
  type ViatomVcominOptions,
  type ViatomVcominFrame,
} from "../dist/local/viatom/vcomin.js";
declare const options: ViatomVcominOptions;
const d = createHealthApi({
  meter: viatomVcominDevice(
    { heartRate: true, events: true, profile: true },
    options,
  ),
}).device("meter");
await d.start({});
const h = await d.getHeartRate();
if (h.status === "ok") {
  const values: Uint8Array = h.data.heartRate.values,
    field: "hr2Raw" = h.data.heartRate.sourceField,
    unit: "native-hr-byte" = h.data.heartRate.unit,
    hr1: number = h.data.heartRate.parameters.hr1Raw;
  void [values, field, unit, hr1];
  if (h.raw.kind === "vcomin-data") {
    const frame: ViatomVcominFrame = h.raw.frame;
    void frame;
  }
}
const native = d.api.connection(),
  id: 21 = native.metadata().sdkModelId,
  model: "VCOMIN" = native.metadata().model;
void [id, model];
const next = await native.read();
if (next) {
  const hr1: number = next.data.hr1Raw,
    hr2: number = next.data.hr2Raw;
  void [hr1, hr2];
}
// @ts-expect-error Source info query is a stub.
native.getInfo();
// @ts-expect-error No undocumented stream control.
native.startRealtime();
// @ts-expect-error Source has no serial/identity report.
native.metadata().serial;
// @ts-expect-error No audio source or unselected metric inferred.
d.getAudio();
// @ts-expect-error One canonical native API property.
d.specific;
// @ts-expect-error Explicit source profile only.
createViatomVcomin({ ...options, profile: "vcomin-auto" });
