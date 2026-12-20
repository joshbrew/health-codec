import { createHealthApi } from "health-codec/api";
import { mentalabDevice } from "health-codec-node/mentalab";
const d = createHealthApi({
  d: mentalabDevice(
    { kind: "markers", uid: "observed", deviceName: "Explore_Test" },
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
const r = await d.getEvents();
if (r.status === "ok") {
  const values: readonly string[] = r.raw.batch.channels[0].values;
  void values;
}
const seconds: number = (await d.api.connection().clockCorrection())
  .offsetSeconds;
void seconds;
// @ts-expect-error No EEG on the explicitly selected marker outlet.
d.getEeg();
