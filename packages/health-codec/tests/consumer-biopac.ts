import { createHealthApi } from "../dist/api/index.js";
import {
  createBiopacClient,
  biopacSnapshotDevice,
  type BiopacXmlValue,
  type BiopacMapping,
} from "../dist/local/biopac.js";
const read = createBiopacClient({ url: "http://localhost:15010/RPC2" });
const channel = { type: "analog", index: 0 } as const;
const scaling: number = (await read.getChannelScaling(channel)).data.scale;
const native: BiopacXmlValue = (await read.getMostRecentSampleValueArray()).raw
  .value;
// @ts-expect-error Writes require an explicit literal allowMutations:true.
read.toggleAcquisition();
// @ts-expect-error Boolean is not an integer flag in the native contract.
read.getMostRecentSampleValueDeliveryEnabled(channel, true);
// @ts-expect-error No invented channel type.
read.getEnabledChannels("ppg");
const writes = createBiopacClient({
  url: "http://localhost:15010/RPC2",
  allowMutations: true,
});
const acknowledged: number = (await writes.setOutputChannel(channel, 0.1)).data;
declare const flag: boolean;
const dynamic = createBiopacClient({
  url: "http://localhost:15010/RPC2",
  allowMutations: flag,
});
// @ts-expect-error Dynamic opt-in cannot promise writes exist at runtime.
dynamic.loadTemplate(new Uint8Array([1]));
const board = createHealthApi({
  board: biopacSnapshotDevice(
    {
      ppg: [{ ...channel, label: "finger", unit: "source-unit" }],
      heartRate: [{ type: "calc", index: 2 }],
    },
    { connect: (_input: Record<string, never>) => writes },
  ),
}).device("board");
await board.start({});
const ppg = await board.getPpg();
if (ppg.status === "ok") {
  const metric: "ppg" = ppg.data.ppg.metric;
  const clock: "not-provided" = ppg.data.ppg.clock;
  const v: number = ppg.data.ppg.channels[0].value;
  const xml: string = ppg.raw.raw.xml;
  void [metric, clock, v, xml];
}
await board.api.connection().getDataType(channel);
await board.api.connection().toggleAcquisition();
// @ts-expect-error No EEG getter without an explicit host channel mapping.
board.getEeg();
// @ts-expect-error Canonical native tools location is .api.
board.specific;
void [native, scaling, acknowledged];

declare const optionalMapping: BiopacMapping;
const optionalDevice = createHealthApi({
  b: biopacSnapshotDevice(optionalMapping, { connect: () => read }),
}).device("b");
// @ts-expect-error An optional mapping cannot promise a PPG getter exists.
optionalDevice.getPpg();
