import { createHealthApi } from "../dist/api/index.js";
import { tmsiLslDevice, type TmsiLslConnection } from "../dist/local/tmsi.js";
declare const connection: TmsiLslConnection & {
  nativeLog(): Promise<{ count: number }>;
};
const board = createHealthApi({
  board: tmsiLslDevice(
    {
      uid: "observed",
      sourceId: "tmsi-1234",
      eeg: [{ key: "channel:0", label: "C3", unit: "uV" }],
      emg: [{ key: "channel:1", label: "BIP1", unit: "uV" }],
    },
    { connect: (_input: Record<string, never>) => connection },
  ),
}).device("board");
await board.start({});
const eeg = await board.getEeg();
if (eeg.status === "ok") {
  const metric: "eeg" = eeg.data.eeg.metric;
  const values: Float32Array = eeg.data.eeg.channels[0].values;
  const raw: Float32Array = eeg.raw.batch.channels[0].values;
  const kind: "EEG" | "STATUS" | "COUNTER" | "-" =
    eeg.raw.tmsi.channels[0].type;
  const std: 0.0008 = eeg.raw.tmsi.synchronization.offsetStdSeconds;
  void [metric, values, raw, kind, std];
}
const emg = await board.getEmg();
if (emg.status === "ok") {
  const metric: "emg" = emg.data.emg.metric;
  void metric;
}
const count: number = (await board.api.connection().nativeLog()).count;
void count;
// @ts-expect-error No inferred ECG getter.
board.getEcg();
// @ts-expect-error STATUS is not a decoded event protocol.
board.getEvents();
// @ts-expect-error Native tools have one canonical location.
board.specific;
