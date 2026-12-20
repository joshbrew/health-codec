import { createHealthApi } from "../dist/api/index.js";
import {
  viatomVtm20fDevice,
  createViatomVtm20f,
  type ViatomVtm20fOptions,
  type ViatomVtm20fFrame,
  type ViatomVtm20fReading,
} from "../dist/local/viatom/vtm20f.js";
declare const options: ViatomVtm20fOptions;
const d = createHealthApi({
  meter: viatomVtm20fDevice(
    {
      oxygenSaturation: true,
      heartRate: true,
      ppg: true,
      events: true,
      profile: true,
    },
    options,
  ),
}).device("meter");
await d.start({});
const o = await d.getOxygenSaturation();
if (o.status === "ok") {
  const values: Uint8Array = o.data.oxygenSaturation.values,
    invalid: Uint8Array = o.data.oxygenSaturation.invalid,
    pi: number = o.data.oxygenSaturation.parameters.sdkPerfusionIndexPercent,
    rate: 1 = o.data.oxygenSaturation.documentedNominalRateHz;
  void [values, invalid, pi, rate];
}
const h = await d.getHeartRate();
if (h.status === "ok") {
  const values: Uint16Array = h.data.heartRate.values,
    unit: "bpm" = h.data.heartRate.unit;
  void [values, unit];
}
const w = await d.getPpg();
if (w.status === "ok") {
  const values: Uint8Array = w.data.ppg.values,
    unit: "native-count" = w.data.ppg.unit,
    rate: 50 = w.data.ppg.documentedNominalRateHz,
    index: number = w.data.ppg.startIndex;
  void [values, unit, rate, index];
  if (w.raw.kind === "vtm20f-data") {
    const frame: ViatomVtm20fFrame = w.raw.frame;
    void frame;
  }
}
const native = d.api.connection(),
  id: 15 = native.metadata().sdkModelId,
  batch: readonly ViatomVtm20fReading[] = await native.readBatch(64);
void [id, batch];
for (const r of batch) {
  if (r.data.kind === "opaque") {
    const reason: "short-wave" | "short-parameters" | "unknown-command" =
      r.data.reason;
    void reason;
  }
}
// @ts-expect-error Source info query is a stub.
native.getInfo();
// @ts-expect-error No fabricated acquisition/control writer.
native.startRealtime();
// @ts-expect-error No native serial reply.
native.metadata().serial;
// @ts-expect-error One canonical native property.
d.specific;
// @ts-expect-error Source profile and data format cannot be autodetected.
createViatomVtm20f({ ...options, profile: "vtm-auto" });
// @ts-expect-error Unsupported/unselected sensor absent.
d.getEcg();
