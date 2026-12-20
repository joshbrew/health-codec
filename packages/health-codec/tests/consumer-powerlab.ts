import { createHealthApi } from "../dist/api/index.js";
import type { HealthEventBatch } from "../dist/api/index.js";
import {
  labChartSourceDevice,
  type LabChartConnection,
  type LabChartMapping,
  type LabChartNativeEvent,
  type LabChartEventReading,
} from "../dist/local/powerlab.js";
declare const connection: LabChartConnection & {
  customLog(): Promise<{ count: number }>;
};
const board = createHealthApi({
  b: labChartSourceDevice(
    { ppg: [{ channelNumber: 1, unit: "host-unit" }] },
    { connect: (_input: Record<string, never>) => connection, events: true },
  ),
}).device("b");
const ppg = await board.getPpg();
if (ppg.status === "ok") {
  const values: Float64Array = ppg.data.ppg.channels[0].values;
  const raw: readonly number[] = ppg.raw.channels[0].raw.result;
  const grid: "native-COM-return-order" = ppg.data.ppg.valueGrid;
  const utc: "not-provided" = ppg.data.ppg.acquisitionTime;
  void [values, raw, grid, utc];
}
const n: number = (await board.api.connection().customLog()).count;
void n;
const events = await board.getEvents();
if (events.status === "ok") {
  const batch: HealthEventBatch<LabChartNativeEvent> = events.data.events;
  const raw: LabChartEventReading = events.raw;
  void [batch, raw];
}
// @ts-expect-error No EEG getter without a host mapping.
board.getEeg();
const plain = createHealthApi({
  b: labChartSourceDevice(
    { emg: [{ channelNumber: 2 }] },
    { connect: () => connection },
  ),
}).device("b");
// @ts-expect-error No event getter without explicit callback selection.
plain.getEvents();
declare const mapping: LabChartMapping;
const dynamic = createHealthApi({
  b: labChartSourceDevice(mapping, { connect: () => connection }),
}).device("b");
// @ts-expect-error Optional mapping cannot promise this getter exists.
dynamic.getEeg();
