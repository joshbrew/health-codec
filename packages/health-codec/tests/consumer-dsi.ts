import { createHealthApi } from "../dist/api/index.js";
import { dsiLslDevice, type DsiLslConnection } from "../dist/local/dsi.js";
declare const connection: DsiLslConnection & {
  clockCorrection(): Promise<{ offsetSeconds: number }>;
};
const board = createHealthApi({
  board: dsiLslDevice(
    {
      uid: "selected",
      eeg: [{ key: "channel:0", label: "C3" }],
      triggers: [{ key: "channel:1", label: "TRG", bits: 8 }],
    },
    { connect: (_input: Record<string, never>) => connection },
  ),
}).device("board");
await board.start({});
const result = await board.getEeg();
if (result.status === "ok") {
  const native: Float32Array = result.data.eeg.channels[0].values;
  const raw:
    | Float32Array
    | Float64Array
    | Int8Array
    | Int16Array
    | Int32Array
    | BigInt64Array
    | readonly string[] = result.raw.batch.channels[0].values;
  const profile: "dsi2lsl-2020" = result.raw.dsi.profile;
  void [native, raw, profile];
}
const events = await board.getEvents();
if (events.status === "ok") {
  const value: string | number = events.data.events[0].code.value;
  void value;
}
const offset: number = (await board.api.connection().clockCorrection())
  .offsetSeconds;
void offset;
const eegOnly = createHealthApi({
  board: dsiLslDevice(
    { uid: "selected", eeg: [{ key: "channel:0", label: "C3" }] },
    { connect: () => connection },
  ),
}).device("board");
// @ts-expect-error Triggerless definition has no event getter.
eegOnly.getEvents();
// @ts-expect-error Raw EEG has no inferred PPG getter.
board.getPpg();
// @ts-expect-error Native tools have one canonical location.
board.specific;
dsiLslDevice(
  {
    uid: "selected",
    eeg: [{ key: "x", label: "C3" }],
    // @ts-expect-error Trigger width must be explicit four/eight bits.
    triggers: [{ key: "y", label: "TRG", bits: 16 }],
  },
  { connect: () => connection },
);
