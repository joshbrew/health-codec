import { createHealthApi } from "../dist/api/index.js";
import {
  viatomBp3Device,
  viatomBp3IndexDevice,
  viatomBp3RecordingDevice,
  type ViatomBp3NativeOptions,
} from "../dist/local/viatom/bp3.js";
declare const options: ViatomBp3NativeOptions;
declare const bytes: Uint8Array;
const filePolicy = {
  profile: "bp3-sdk139-stored",
  expectedVersion: 1,
  expectedType: 2,
} as const;
const live = createHealthApi({
  d: viatomBp3Device(
    { ecg: true, pressure: true, heartRate: true, profile: true },
    options,
  ),
}).device("d");
await live.start({});
const r = await live.getEcg();
if (r.status === "ok") {
  const rate: 125 | null = r.data.ecg.documentedSampleRateHz;
  if (
    r.raw.kind === "bp3-live" &&
    r.raw.data.parameter.kind === "bp-ecg-measuring"
  ) {
    const n: number = r.raw.data.parameter.heartRate;
    void n;
  }
  void rate;
}
const config = await live.api.connection().getConfig();
const volume: 0 | 1 | 2 | 3 | null = config.data.volume;
const users = await live.api
  .connection()
  .readIndex({ ...filePolicy, kind: "users" });
const name: string | null = users.data.records[0].firstName;
const index = createHealthApi({
  d: viatomBp3IndexDevice(
    { bloodPressure: true, profile: true },
    {
      ...filePolicy,
      kind: "blood-pressure",
      expectedUid: 1,
      source: options.source,
      bytes,
    },
  ),
}).device("d");
await index.start({});
const pressure = await index.getBloodPressure();
if (pressure.status === "ok") {
  const wave: boolean = pressure.data.bloodPressure.records[0].hasWave;
  void wave;
}
// @ts-expect-error An index has no waveform getter.
index.getEcg();
const stored = createHealthApi({
  d: viatomBp3RecordingDevice(
    { ecg: true, profile: true },
    {
      ...filePolicy,
      kind: "ecg",
      context: { uid: 1, timeRawSeconds: 0 },
      source: options.source,
      bytes,
    },
  ),
}).device("d");
await stored.start({});
const e = await stored.getEcg();
if (e.status === "ok") {
  const values: Int16Array = e.data.ecg.values;
  void values;
}
// @ts-expect-error ECG10 files contain no HR summary.
stored.getHeartRate();
const wave = createHealthApi({
  d: viatomBp3RecordingDevice(
    { pressure: true, profile: true },
    {
      ...filePolicy,
      kind: "pressure",
      context: { uid: 1, timeRawSeconds: 0 },
      source: options.source,
      bytes,
    },
  ),
}).device("d");
const profile = await wave.getProfile();
if (profile.status === "ok") {
  const word: 1 | 2 | 3 | 4 = profile.data.profile.config.wordBytes;
  void word;
}
const result = await wave.getPressure();
if (result.status === "ok") {
  const values: Uint32Array = result.data.pressure.values;
  void values;
}
// @ts-expect-error Pressure recordings have no ECG getter.
wave.getEcg();
// @ts-expect-error Explicit reviewed model selector required.
viatomBp3Device({ ecg: true }, { ...options, model: "BP2W" });
// @ts-expect-error One canonical native tools property.
live.specific;
void [volume, name];
