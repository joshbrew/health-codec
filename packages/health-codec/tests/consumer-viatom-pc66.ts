import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPc66,
  viatomPc66Device,
  type ViatomPc66Options,
  type ViatomPc66Frame,
} from "../dist/local/viatom/pc66.js";
declare const options: ViatomPc66Options;
const d = createHealthApi({
  ox: viatomPc66Device(
    { oxygenSaturation: true, ppg: true, events: true, profile: true },
    options,
  ),
}).device("ox");
await d.start({});
const result = await d.getOxygenSaturation();
if (result.status === "ok") {
  const pulse: number = result.data.oxygenSaturation.parameters.pulseRate;
  const pi: number =
    result.data.oxygenSaturation.parameters.perfusionIndexPercent;
  void [pulse, pi];
  if (result.raw.kind === "pc66-data") {
    const raw: ViatomPc66Frame = result.raw.frame;
    const family: "pc66" = raw.family;
    void family;
  }
}
const profile = await d.getProfile();
if (profile.status === "ok") {
  const p: "pc66-sdk139" = profile.data.profile.profile;
  const model: "PC-66B" | "PC66B-VE" = profile.data.profile.model;
  void [p, model];
}
const native = d.api.connection(),
  info = await native.getInfo(),
  serial = await native.getSerial();
const family: "pc66" = info.frame.family;
const kind: "serial" = serial.data.kind;
const raw: Uint8Array = serial.data.raw;
void [family, kind, raw];
const wave = await d.getPpg();
if (wave.status === "ok") {
  const source: Uint8Array = wave.data.ppg.sourceSamples;
  const full: Uint8Array = wave.data.ppg.highBits;
  void [source, full];
}
// @ts-expect-error Native serial body is required on both selected models.
createViatomPc66({ ...options, expectedSerialPayload: undefined });
// @ts-expect-error PC60 is not an alias in the PC66 model set.
createViatomPc66({ ...options, model: "PC-60FW" });
// @ts-expect-error Only selected common methods appear in hints.
d.getHeartRate();
// @ts-expect-error No invented clinical/ECG API.
d.getEcg();
// @ts-expect-error One canonical native property.
d.specific;
