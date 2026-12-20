import { createHealthApi } from "../dist/api/index.js";
import {
  viatomBs1Device,
  viatomBs1Access,
  type ViatomBs1Options,
  type ViatomBs1Realtime,
} from "../dist/local/viatom/bbsm-bs1.js";
declare const options: ViatomBs1Options;
const d = createHealthApi({
  baby: viatomBs1Device(
    { respiration: true, temperature: true, events: true, profile: true },
    options,
  ),
}).device("baby");
await d.start({});
const r = await d.getRespiration();
if (r.status === "ok") {
  const data: ViatomBs1Realtime = r.data.respiration,
    signed: number = data.temperatureRaw,
    counter: number = data.startupRaw,
    validity: "not-established" = data.validity;
  void [signed, counter, validity];
}
const native = d.api.connection(),
  id: 185 = native.metadata().sdkModelId,
  model: "BBSM BS1" = native.metadata().model,
  flags: number = (await native.getConfig()).data.lampSwitch.unknownBitsRaw,
  serial: string | null = (await native.getInfo()).data.serial.value,
  battery: number = (await native.getBattery()).data.millivoltsRaw;
void [id, model, flags, serial, battery];
const t = await d.getTemperature();
if (t.status === "ok") {
  const values: Float64Array = t.data.temperature.values,
    unit: "Cel" = t.data.temperature.unit;
  void [values, unit];
}
// @ts-expect-error No raw accelerometer stream inferred from categorical posture.
d.getAccelerometer();
// @ts-expect-error No configuration write in selected read-only profile.
native.setConfig({});
const directory = await native.getFileList();
const signedCount: number = directory.data.sdkCountSigned;
const file = await native.readFileContent(directory.data.files[0]);
const original: Uint8Array = file.data.content;
void [signedCount, original];
// @ts-expect-error One canonical native API property.
d.specific;
// @ts-expect-error Wrong protocol/device selection.
viatomBs1Device({ respiration: true }, { ...options, profile: "bbsm-s1" });
const lamp = (await native.getConfig()).data.lampWorkTime;
if (lamp.mode === "minutes") {
  const minutes: number = lamp.minutes;
  void minutes;
} else {
  const sentinel: null = lamp.minutes;
  void sentinel;
}

const access = d.api.connection().metadata().security,
  encrypted: false = access.encryptedSession.implemented,
  mode: "requires-session-contract" = access.encryptedSession.status,
  policy: typeof viatomBs1Access = access;
void [encrypted, mode, policy];

await d.disconnect();
