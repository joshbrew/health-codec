import { createHealthApi } from "health-codec/api";
import { tmsiDevice } from "health-codec-node/tmsi";
const board = createHealthApi({
  board: tmsiDevice(
    {
      uid: "observed",
      sourceId: "tmsi-1234",
      emg: [{ key: "channel:0", label: "UNI1", unit: "uV" }],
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
}).device("board");
await board.start({});
const result = await board.getEmg();
if (result.status === "ok") {
  const f: Float32Array = result.data.emg.channels[0].values;
  void f;
}
const correction: number = (await board.api.connection().clockCorrection())
  .offsetSeconds;
void correction;
// @ts-expect-error No inferred EEG route for an EMG-only assignment.
board.getEeg();
