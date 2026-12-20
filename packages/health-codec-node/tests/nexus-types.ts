import { nexusFileDevice } from "health-codec-node/nexus";
import { createHealthApi } from "health-codec/api";
const board = createHealthApi({
  b: nexusFileDevice(
    { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
    {
      path: "C:/trusted/export.edf",
      source: {
        targetUserId: "owner",
        connectionId: "file",
        deviceId: "board",
        transport: "file",
      },
      events: true,
    },
  ),
}).device("b");
const r = await board.getEeg();
if (r.status === "ok") {
  const digital: Int16Array = r.raw.record!.signals[0].digital;
  void digital;
}
await board.getEvents();
// @ts-expect-error No PPG mapping.
board.getPpg();
