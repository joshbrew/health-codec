import { createHealthApi } from "../dist/api/index.js";
import {
  viatomLpm311Device,
  type ViatomLpm311Options,
  type ViatomLpm311Data,
  type ViatomLpm311Reading,
} from "../dist/local/viatom/lpm311.js";
declare const options: ViatomLpm311Options;
const d = createHealthApi({
  analyzer: viatomLpm311Device(
    { lipids: true, events: true, profile: true },
    options,
  ),
}).device("analyzer");
await d.start({});
const r = await d.getLipids();
if (r.status === "ok") {
  const panel: ViatomLpm311Data = r.data.lipids,
    unit: "mmol/L" | "mg/dL" | null = panel.unit,
    ldl: number | null = panel.sdk.calculatedLdl,
    clock: "device-local-civil-unspecified-zone" = panel.calendar.clockBasis,
    word: number | null = panel.reported.cholesterol.word;
  void [unit, ldl, clock, word];
  if (r.raw.kind === "lpm311-data") {
    const bytes: Uint8Array = r.raw.frame.raw;
    void bytes;
  }
}
const native = d.api.connection(),
  id: 78 = native.metadata().sdkModelId,
  records: readonly ViatomLpm311Reading[] = await native.readBatch(),
  receipt = await native.requestData(),
  complete: false = receipt.acquisitionComplete;
void [id, records, complete];
// @ts-expect-error Lipid analyzer is not a glucose source.
d.getGlucose();
if (r.status === "ok") {
  // @ts-expect-error LDL is calculated by SDK,not another raw reported analyte.
  r.data.lipids.reported.ldl;
}
// @ts-expect-error Source has no native serial query.
native.getInfo();
// @ts-expect-error No source measurement/settings actuation.
native.startMeasurement();
// @ts-expect-error One canonical native property.
d.specific;
