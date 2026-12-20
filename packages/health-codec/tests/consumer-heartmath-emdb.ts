import { createHealthApi } from "../dist/api/index.js";
import {
  emWaveSessionDevice,
  type EmWaveSessionInput,
  type EmWaveOwnedInput,
  type EmWavePrimaryData,
} from "../dist/files/heartmath-emdb.js";
declare const row: EmWavePrimaryData;
const input: EmWaveSessionInput = { databaseVersion: 9, row };
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "d",
  transport: "file",
};
const definition = emWaveSessionDevice({
  source,
  parser: { expected: { clientRecId: 7, testRecId: 3n } },
  ibiUnit: null,
  sampledIbiRateHz: null,
  ppg: true,
  open: (_: Record<string, never>): EmWaveOwnedInput => ({ input }),
});
const board = createHealthApi({ board: definition }).device("board");
await board.start({});
const h = await board.getHrv();
if (h.status === "ok") {
  const live: Int32Array | undefined = h.data.hrv.liveIbi.native?.values;
  const sampled: "uniformly-sampled" = h.data.hrv.sampledIbi.provenance;
  const raw: Uint8Array | undefined = h.raw.tracks.LiveIBI?.bytes;
  const time: number | bigint | null = h.raw.metadata.native.IBIStartTime;
  void [live, sampled, raw, time];
}
const p = await board.getPpg();
if (p.status === "ok") {
  const native: Uint16Array = p.data.ppg.native.values;
  void native;
}
const bytes: Uint8Array = await board.api
  .connection()
  .readBytes("ArtifactFlag", 0, 4);
void bytes;
const scalar = board.api.connection().metadata().fields.Free2;
if (scalar?.storage === "scalar") {
  const value: number | bigint | string = scalar.value;
  void value;
}
const hrvOnly = createHealthApi({
  board: emWaveSessionDevice({
    source,
    parser: { expected: { clientRecId: 7, testRecId: 3 } },
    ibiUnit: "ms",
    sampledIbiRateHz: 2,
    open: () => ({ input }),
  }),
}).device("board");
// @ts-expect-error Native Pulse capability is explicitly selected,not assumed.
hrvOnly.getPpg();
// @ts-expect-error Session records offer no live EEG.
board.getEeg();
// @ts-expect-error No live hardware control is invented.
board.api.connection().startSensor();
// @ts-expect-error One canonical native API.
board.specific;
