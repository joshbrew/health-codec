import { createHealthApi } from "../dist/api/index.js";
import {
  viatomBp2wDevice,
  viatomBp2wRecordingDevice,
  openViatomBp2wRecording,
  type ViatomBp2wNativeOptions,
} from "../dist/local/viatom/bp2w.js";
declare const options: ViatomBp2wNativeOptions;
declare const bytes: Uint8Array;
const device = createHealthApi({
  bp: viatomBp2wDevice({ ecg: true, profile: true, heartRate: true }, options),
}).device("bp");
await device.start({});
const result = await device.getEcg();
if (result.status === "ok") {
  const samples: Int16Array = result.data.ecg.values;
  if (result.raw.kind === "bp2w-live") {
    const profile: "bp2w-sdk139-rt" = result.raw.data.profile;
    const nativeClock: "not-provided" = result.raw.data.clockBasis;
    void [profile, nativeClock];
  }
  void samples;
}
const config = await device.api.connection().getConfig();
const interval: 30 | 60 | 90 | 120 | null = config.data.averageIntervalSeconds;
const metadata = await device.getProfile();
if (metadata.status === "ok") {
  const family: "bp2w" = metadata.data.profile.info.family;
  void family;
}
// @ts-expect-error No blood-pressure getter unless selected.
device.getBloodPressure();
// @ts-expect-error No duplicated native tools alias.
device.specific;
// @ts-expect-error LP-BP2W is not this profile.
viatomBp2wDevice({ ecg: true }, { ...options, profile: "lp-bp2w" });
const recording = createHealthApi({
  stored: viatomBp2wRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      source: options.source,
      bytes,
      profile: "bp2w-sdk139-stored",
      kind: "ecg",
      expectedVersion: 1,
      checksum: "preserve",
    },
  ),
}).device("stored");
await recording.start({});
const r = await recording.getProfile();
if (r.status === "ok") {
  const kind: "ecg" = r.data.profile.kind;
  const storedProfile: "bp2w-sdk139-stored" = r.data.profile.profile;
  const rate: 125 = r.data.profile.sampleRateHz;
  void [kind, storedProfile, rate];
}
// @ts-expect-error ECG file selection does not create a blood-pressure getter.
recording.getBloodPressure();
const reader = openViatomBp2wRecording(bytes, {
  profile: "bp2w-sdk139-stored",
  kind: "blood-pressure",
  expectedVersion: 1,
  checksum: "preserve",
});
const sys: number = reader.readBlock().data.systolicRaw;
void [interval, sys];
