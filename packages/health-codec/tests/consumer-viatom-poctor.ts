import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPoctor,
  viatomPoctorDevice,
  type ViatomPoctorOptions,
  type ViatomPoctorFrame,
  type ViatomPoctorField,
} from "../dist/local/viatom/poctor.js";
declare const options: ViatomPoctorOptions;
const d = createHealthApi({
  meter: viatomPoctorDevice(
    { glucose: true, events: true, profile: true },
    options,
  ),
}).device("meter");
await d.start({});
const r = await d.getGlucose();
if (r.status === "ok") {
  const value: number | null = r.data.glucose.value,
    unit: "mmol/L" = r.data.glucose.unit,
    divisor: 10 = r.data.glucose.divisor,
    limit: "low" | "high" | null = r.data.glucose.limit;
  void [value, unit, divisor, limit];
  if (r.data.glucose.sdk.state === "produced") {
    const fields: readonly ViatomPoctorField[] =
      r.data.glucose.sdk.fallbackFields;
    void fields;
  } else {
    const reason: "int32-overflow" = r.data.glucose.sdk.reason;
    void reason;
  }
  if (r.raw.kind === "poctor-data") {
    const frame: ViatomPoctorFrame = r.raw.frame;
    const integrity: "crlf-only-no-checksum" = frame.integrity;
    void integrity;
  }
}
const native = d.api.connection(),
  next = await native.read();
if (next?.data.kind === "measurement") {
  if (next.data.analyte === "uric-acid") {
    const unit: "µmol/L" = next.data.unit,
      divisor: 1 = next.data.divisor;
    void [unit, divisor];
  }
  const year: number | null | undefined = next.data.clock?.year;
  void year;
}
const model: 79 = native.metadata().sdkModelId;
void model;
// @ts-expect-error No invented native identity query.
native.getInfo();
// @ts-expect-error No undocumented polling/history/writer API.
native.readHistory();
// @ts-expect-error One canonical native-tools property.
d.specific;
// @ts-expect-error No false serial/model proof.
native.metadata().serial;
if (next?.data.kind === "measurement" && next.data.clock) {
  // @ts-expect-error Minute-civil fields do not fabricate seconds.
  next.data.clock.second;
}
// @ts-expect-error Unsupported common metrics are not selected.
viatomPoctorDevice({ heartRate: true }, options);
// @ts-expect-error Explicit source profile required.
createViatomPoctor({ ...options, profile: "poctor-auto" });
