import { createHealthApi } from "../dist/api/index.js";
import { viatomDevice, createViatom } from "../dist/local/viatom.js";
import {
  createViatomOxyModel,
  viatomOxyModelDevice,
  type ViatomOxyModelOptions,
} from "../dist/local/viatom/oxy-models.js";
declare const options: ViatomOxyModelOptions<"SleepU">;
const d = createHealthApi({
  ring: viatomOxyModelDevice(
    { oxygenSaturation: true, profile: true },
    options,
  ),
}).device("ring");
await d.start({});
const p = await d.getProfile();
if (p.status === "ok") {
  const model: "SleepU" = p.data.profile.model;
  const id: 6 = p.data.profile.sdkModelId;
  const family: "oxy" = p.data.profile.family;
  const profile: "oxy-classic-models-sdk139" = p.data.profile.profile;
  void [model, id, family, profile];
}
const c = d.api.connection(),
  metadata = c.metadata(),
  battery = await c.getBattery(),
  files = await c.listFiles();
const model: "SleepU" = metadata.model,
  word: number = battery.pulseRate,
  version: string | number | undefined = metadata.info.SoftwareVer;
void [model, word, version, files.raw.raw];
const copy = createViatomOxyModel({ ...options, model: "KidsO2" });
const exact: "KidsO2" = copy.metadata().model;
const id: 11 = copy.metadata().sdkModelId;
void [exact, id];
// @ts-expect-error Newer standalone O2MP uses a different dispatcher and is not a classic alias.
createViatomOxyModel({ ...options, model: "O2MP" });
// @ts-expect-error No OxyII-only native config getter on a classic handle.
c.getConfig();
// @ts-expect-error Only selected common getters appear.
d.getHeartRate();
// @ts-expect-error One canonical native property.
d.specific;
// @ts-expect-error Stable expected INFO is required.
createViatomOxyModel({ ...options, expectedInfo: undefined });

const optical = createHealthApi({
  ox: viatomOxyModelDevice({ ppg: "raw-optical", profile: true }, options),
}).device("ox");
await optical.start({});
const paired = await optical.getPpg();
if (paired.status === "ok") {
  if (paired.data.ppg.kind === "samples") {
    const ir: Uint32Array = paired.data.ppg.infrared,
      signed: Int32Array = paired.data.ppg.infraredSdkSigned,
      motion: Uint8Array = paired.data.ppg.motion,
      rate: 150 = paired.data.ppg.nominalSampleRateHz;
    void [ir, signed, motion, rate];
    // @ts-expect-error Raw optical data is not a display waveform array.
    paired.data.ppg[0].values;
  } else {
    const raw: Uint8Array = paired.data.ppg.raw;
    void raw;
    // @ts-expect-error An acknowledgement does not fabricate sensor arrays.
    paired.data.ppg.infrared;
  }
}
const raw = await optical.api.connection().getRawPpg();
const hostClock: "host-receipt" = raw.clockBasis,
  start: number = raw.startIndex;
void [hostClock, start];
// @ts-expect-error Only selected getters appear.
optical.getHeartRate();
// OxyII raw optical common selection now uses05/0701.
viatomDevice({ ppg: "raw-optical" }, { ...options, family: "oxy2" });
const oxy2 = createViatom({
  ...options,
  family: "oxy2",
  expectedInfo: undefined,
});
// OxyII exposes its independently typed raw optical method.
oxy2.getRawPpg();
