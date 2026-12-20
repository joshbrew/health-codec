import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomS3,
  viatomS3Device,
  decodeViatomS3Data,
  type ViatomS3Options,
} from "../dist/local/viatom/oxy-s3.js";
declare const options: ViatomS3Options;
const d = createHealthApi({
  s3: viatomS3Device(
    { ppg: "raw-optical", accelerometer: true, sleep: true, profile: true },
    options,
  ),
}).device("s3");
await d.start({});
const p = await d.getPpg();
if (p.status === "ok") {
  const ir: Uint32Array = p.data.ppg.infrared,
    signed: Int32Array = p.data.ppg.infraredSdkSigned;
  void [ir, signed];
}
const a = await d.getAccelerometer();
if (a.status === "ok") {
  const x: Int16Array = a.data.accelerometer.x;
  void x;
}
const s = await d.getSleep();
if (s.status === "ok") {
  const word: number = s.data.sleep.startTimestampRaw;
  void word;
}
const c = d.api.connection();
const ack = await c.setStreaming({
  parameters: true,
  wave: false,
  ppg: true,
  accelerometer: true,
});
const frameFamily: "oxy-s3" = ack.frame.family,
  model: "BBSM S3" = c.metadata().model,
  id: 199 = c.metadata().sdkModelId;
void [frameFamily, model, id];
// @ts-expect-error Raw optical demand is a different native profile.
c.getRawPpg();
// @ts-expect-error Unselected getter absent.
d.getHeartRate();
// @ts-expect-error Full four-feed mask is required.
c.setStreaming({ ppg: true });
// @ts-expect-error No configuration/factory writer.
c.setConfig({});
// @ts-expect-error Other models/editions have no inferred selected S3 binding.
createViatomS3({ ...options, model: "SleepU" });
const wave = createHealthApi({
  wave: viatomS3Device({ ppg: true }, options),
}).device("wave");
const w = await wave.getPpg();
if (w.status === "ok") {
  const values: Uint8Array = w.data.ppg.values;
  void values;
  // @ts-expect-error Display waveform is not raw optical paired data.
  w.data.ppg.infrared;
}
const data = decodeViatomS3Data(17, new Uint8Array(80));
if (data.kind === "parameters") {
  const pulse: number = data.pulseRate;
  void pulse;
}
