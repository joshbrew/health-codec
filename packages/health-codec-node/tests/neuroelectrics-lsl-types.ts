import { createHealthApi } from "health-codec/api";
import {
  neuroelectricsLslDevice,
  type NeuroelectricsLslNativeOptions,
} from "health-codec-node/neuroelectrics/lsl";
import type { NeuroelectricsLslConfig } from "health-codec/local/neuroelectrics/lsl";
declare const options: NeuroelectricsLslNativeOptions;
declare const config: Extract<NeuroelectricsLslConfig, { kind: "events" }>;
const board = createHealthApi({
  board: neuroelectricsLslDevice(config, options),
}).device("board");
await board.start({});
const r = await board.getEvents();
if (r.status === "ok") {
  const raw: Int32Array = r.raw.batch.channels[0].values;
  void raw;
}
const native = board.api.connection();
const correction = await native.clockCorrection();
const offset: number = correction.offsetSeconds;
void offset;
neuroelectricsLslDevice(config, {
  ...options,
  // @ts-expect-error No guessed resolver/selector replaces explicit UID.
  selector: { property: "name", value: "NIC" },
});
// @ts-expect-error Source identity stays in host configuration.
board.start({ source: { targetUserId: "other" } });
// @ts-expect-error An inlet is not a stimulation controller or marker outlet.
native.push({});
