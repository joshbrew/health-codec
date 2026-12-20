import {
  labChartDevice,
  openLabChart,
  type LabChartOptions,
} from "health-codec-node/powerlab";
import { createHealthApi } from "health-codec/api";
declare const options: Omit<LabChartOptions, "channels" | "events" | "signal">;
const board = createHealthApi({
  b: labChartDevice(
    { eeg: [{ channelNumber: 1 }] },
    { ...options, events: true },
  ),
}).device("b");
const eeg = await board.getEeg();
if (eeg.status === "ok") {
  const values: Float64Array = eeg.data.eeg.channels[0].values;
  const request: 0 = eeg.raw.channels[0].raw.request.dataType;
  void [values, request];
}
await board.getEvents();
await board.api.connection().getRecordSecsPerTick(0);
const report: false = (await board.api.connection().close()).applicationClosed;
void report;
// @ts-expect-error No arbitrary write/macro/selection calls.
board.api.connection().StartSampling();
board.api.connection().getChannelData({
  channelNumber: 1,
  recordNumber: 1,
  startTick: 1,
  tickCount: 10,
  // @ts-expect-error Fixed verified native data mode0;no guessed selector semantics.
  dataType: 1,
});
const plain = createHealthApi({
  b: labChartDevice({ ppg: [{ channelNumber: 1 }] }, options),
}).device("b");
// @ts-expect-error Event subscription is explicit.
plain.getEvents();
declare const flag: boolean;
const dynamic = createHealthApi({
  b: labChartDevice(
    { ppg: [{ channelNumber: 1 }] },
    { ...options, events: flag },
  ),
}).device("b");
// @ts-expect-error A dynamic boolean cannot promise a common event getter.
dynamic.getEvents();
const connection = await openLabChart({ ...options, channels: [1] });
const native: readonly number[] = (
  await connection.getChannelData({
    channelNumber: 1,
    recordNumber: 1,
    startTick: 1,
    tickCount: 5,
  })
).result;
void native;
