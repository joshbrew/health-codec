import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPc300,
  viatomPc300Device,
  type ViatomPc300Options,
  type ViatomPc300Frame,
  type ViatomPc300TempMode,
} from "../dist/local/viatom/pc300.js";
declare const options: ViatomPc300Options;
const d = createHealthApi({
  pc: viatomPc300Device(
    {
      ecg: true,
      bloodPressure: true,
      glucose: true,
      temperature: true,
      heartRate: true,
      events: true,
      profile: true,
    },
    options,
  ),
}).device("pc");
await d.start({});
const e = await d.getEcg();
if (e.status === "ok") {
  const words: Uint16Array = e.data.ecg.sourceWords,
    center: Int16Array = e.data.ecg.centeredCounts,
    values: Float32Array = e.data.ecg.values,
    rate: 150 = e.data.ecg.documentedNominalRateHz,
    digit: 0 | 1 = e.data.ecg.digit;
  void [words, center, values, rate, digit];
  if (e.raw.kind === "pc300-data") {
    const frame: ViatomPc300Frame = e.raw.frame;
    void frame;
  }
}
const g = await d.getGlucose();
if (g.status === "ok") {
  const value: number | null = g.data.glucose.value,
    unit: "mmol/L" | "mg/dL" = g.data.glucose.unit;
  void [value, unit];
}
const t = await d.getTemperature();
if (t.status === "ok") {
  const sdk: number = t.data.temperature.sdkValueCelsius;
  void sdk;
}
const b = await d.getBloodPressure();
if (b.status === "ok" && b.data.bloodPressure.kind === "blood-pressure-error") {
  const code: number = b.data.bloodPressure.codeRaw;
  void code;
}
const h = await d.getHeartRate();
if (h.status === "ok") {
  const origin: "ecg" | "oxygen" | "blood-pressure" = h.data.heartRate.origin;
  void origin;
}
const c = d.api.connection(),
  info = await c.getInfo(),
  bp = await c.getBpMode(),
  temp = await c.getTempMode();
const id: 55 | 94 | 104 | 111 | 122 | 128 | 186 | 187 | 191 = info.sdkModelId,
  encoding: "decimal-nibble-text" = info.info.versionEncoding,
  battery: number | undefined = info.info.batteryLevelRaw;
void [id, encoding, battery];
await c.setBpMode(1);
await c.setTempMode(66 as ViatomPc300TempMode);
await c.setEcgDigit(1);
await c.startEcg();
await c.stopEcg();
await c.startBloodPressure();
await c.stopBloodPressure();
const event = await c.read();
if (event?.data.kind === "analyte") {
  const unit: "unestablished" = event.data.unit;
  void unit;
}
// @ts-expect-error One canonical native-tools property.
d.specific;
// @ts-expect-error Unselected getter absent.
d.getPpg();
// @ts-expect-error Strict native mode values.
c.setBpMode(3);
// @ts-expect-error Strict native temperature mode values.
c.setTempMode(0);
// @ts-expect-error No hidden global gain alias.
c.setEcgDigit(2);
// @ts-expect-error No invented file/history/deletion interface.
c.readHistory();
// @ts-expect-error Explicit INFO edition,pins and model required;no auto probing.
createViatomPc300({ ...options, infoEdition: "auto" });
// @ts-expect-error Exact reviewed SDK selection names only;no automatic spelling aliases.
createViatomPc300({ ...options, model: "PC200" });
