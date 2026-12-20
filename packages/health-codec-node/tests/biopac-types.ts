import {
  biopacDevice,
  openBiopacReceiver,
  type BiopacReceiverOptions,
} from "health-codec-node/biopac";
import { createHealthApi } from "health-codec/api";
import type { BiopacBinaryLayout } from "health-codec/local/biopac";
declare const layout: BiopacBinaryLayout;
declare const source: BiopacReceiverOptions["source"];
const options = {
  transport: "tcp",
  localAddress: "127.0.0.1",
  remoteAddress: "127.0.0.1",
  source,
  streams: [{ id: "single", port: 15020, layout, startIndex: 0 }],
} as const;
const receiver = await openBiopacReceiver(options);
const address: number = receiver.addresses[0].port;
const discarded: number = (await receiver.inspect()).discardedPackets;
const board = createHealthApi({
  board: biopacDevice({ ppg: [{ type: "analog", index: 0 }] }, options),
}).device("board");
const result = await board.getPpg();
if (result.status === "ok") {
  const kind: "waveform" = result.data.ppg.kind;
  const indices: Float64Array = result.data.ppg.segments[0].channels[0].indices;
  const raw: Uint8Array = result.raw.packet.raw;
  void [kind, indices, raw];
}
const report: boolean = (await board.api.connection().close()).forced;
// @ts-expect-error No EEG getter without a declared metric/channel mapping.
board.getEeg();
// @ts-expect-error Receiver cannot toggle the external acquisition or physical outputs.
board.api.connection().toggleAcquisition();
openBiopacReceiver({
  ...options,
  transport: "udp",
  // @ts-expect-error UDP needs an exact configured datagram size.
  streams: [{ id: "udp", port: 0, layout }],
});
openBiopacReceiver({
  ...options,
  // @ts-expect-error Headerless TCP requires a host-declared starting index.
  streams: [{ id: "single", port: 0, layout }],
});
void [address, discarded, report];
