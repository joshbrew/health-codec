import { createHealthApi, type HealthEventBatch } from "../dist/api/index.js";
import {
  nexusEdfDevice,
  type EdfEventRaw,
  type EdfMapping,
} from "../dist/local/nexus.js";
declare const file: File;
const source = {
  targetUserId: "owner",
  connectionId: "session",
  deviceId: "export",
  transport: "file",
};
const board = createHealthApi({
  b: nexusEdfDevice(
    { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
    {
      source,
      open: (_input: Record<string, never>) => ({ input: file }),
      events: true,
    },
  ),
}).device("b");
await board.start({});
const r = await board.getEeg();
if (r.status === "ok") {
  const native: Int16Array = r.data.eeg.channels[0].digital;
  const format: "edf" = r.raw.header.format;
  const rawDigital: Int16Array = r.raw.record!.signals[0].digital;
  void [format, rawDigital];
  const physical: Float64Array | undefined = r.data.eeg.channels[0].physical;
  const header: Uint8Array = r.raw.header.raw;
  const onset: number | null = r.data.eeg.onsetSeconds;
  void [native, physical, header, onset];
}
const e = await board.getEvents();
if (e.status === "ok") {
  const batch: HealthEventBatch<EdfEventRaw> = e.data.events;
  void batch;
}
// @ts-expect-error No PPG mapping means no PPG getter.
board.getPpg();
declare const dynamic: EdfMapping;
const uncertain = createHealthApi({
  b: nexusEdfDevice(dynamic, { source, open: () => ({ input: file }) }),
}).device("b");
// @ts-expect-error Optional mappings cannot promise a getter.
uncertain.getEeg();
