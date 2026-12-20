import { createHealthApi, type HealthEventBatch } from "../dist/api/index.js";
import {
  unisensDevice,
  openUnisens,
  UnisensError,
  type UnisensSource,
  type UnisensBlock,
  type UnisensMapping,
  type UnisensReading,
} from "../dist/files/unisens.js";
declare const source: UnisensSource;
const options = {
  source: {
    targetUserId: "owner",
    connectionId: "recording",
    deviceId: "dataset",
    transport: "file",
  },
  open: () => source,
};
const b = createHealthApi({
  b: unisensDevice(
    {
      ecg: { id: "ecg.bin", dataType: "int16" },
      heartRate: { id: "hr.bin", dataType: "uint64" },
      events: { id: "events.csv" },
    },
    options,
  ),
}).device("b");
const r = await b.getEcg();
if (r.status === "ok") {
  const exact: Int16Array = r.data.ecg.channels[0].digital;
  const rate: number | undefined = r.data.ecg.entry.sampleRate;
  void [exact, rate];
}
const hr = await b.getHeartRate();
if (hr.status === "ok") {
  const exact: BigUint64Array = hr.data.heartRate.channels[0].digital;
  void exact;
}
// @ts-expect-error No inferred temperature route.
b.getTemperature();
const e = await b.getEvents();
if (e.status === "ok") {
  const batch: HealthEventBatch<UnisensReading> = e.data.events;
  void batch;
}
const native = await openUnisens(source);
const header = native.metadata();
const start: string = header.timestampStart;
void start;
declare const block: UnisensBlock;
if (block.kind !== "event" && block.dataType === "int64") {
  const exact: BigInt64Array = block.channels[0].digital;
  void exact;
}
declare const mapping: UnisensMapping;
const maybe = createHealthApi({ x: unisensDevice(mapping, options) }).device(
  "x",
);
// @ts-expect-error Optional mappings cannot promise a getter.
maybe.getEeg();
void UnisensError;
