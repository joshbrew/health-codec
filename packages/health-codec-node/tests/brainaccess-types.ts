import { createHealthApi } from "health-codec/api";
import { brainAccessDevice } from "health-codec-node/brainaccess";
const d = createHealthApi({
  d: brainAccessDevice(
    {
      uid: "observed",
      sourceId: "session-id",
      eeg: ["C3"],
      accelerometer: true,
    },
    {
      libraryPath: "C:/explicit/liblsl.dll",
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "d",
        transport: "lsl",
      },
    },
  ),
}).device("d");
await d.start({});
const r = await d.getEeg();
if (r.status === "ok") {
  const raw: Float32Array = r.raw.batch.channels[0].values;
  void raw;
}
const seconds: number = (await d.api.connection().clockCorrection())
  .offsetSeconds;
void seconds;
// @ts-expect-error No gyroscope in the selected profile.
d.getGyroscope();
