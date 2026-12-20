import {
  unisensDirectoryDevice,
  openUnisensDirectory,
} from "health-codec-node/unisens";
import { createHealthApi } from "health-codec/api";
const b = createHealthApi({
  b: unisensDirectoryDevice(
    { ecg: { id: "ecg.bin", dataType: "int16" } },
    {
      path: "C:/trusted/recording",
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "d",
        transport: "file",
      },
    },
  ),
}).device("b");
const r = await b.getEcg();
if (r.status === "ok") {
  const exact: Int16Array = r.data.ecg.channels[0].digital;
  void exact;
}
// @ts-expect-error No unmapped EEG getter.
b.getEeg();
const recording = await openUnisensDirectory({
  path: "C:/trusted/recording",
  maxOpenFiles: 4,
});
const version: "2.0" = recording.metadata().version;
void version;
