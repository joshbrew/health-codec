import { createHealthApi } from "health-codec/api";
import {
  createNeuroelectricsTcp,
  neuroelectricsTcpDevice,
  type NeuroelectricsTcpNativeOptions,
} from "health-codec-node/neuroelectrics/tcp";
declare const options: NeuroelectricsTcpNativeOptions;
const layout = {
  eeg: [{ label: "C3" }],
  markers: true,
  sampleRateHz: 500,
} as const;
const board = createHealthApi({
  board: neuroelectricsTcpDevice(layout, { ...options, markerWrites: true }),
}).device("board");
await board.start({});
const r = await board.getEeg();
if (r.status === "ok") {
  const value: Int32Array = r.data.eeg.channels[0].values;
  const raw: Uint8Array = r.raw.packet.bytes;
  void [value, raw];
}
await board.api.connection().writeMarker(4);
await board.getEvents();
const readonly = await createNeuroelectricsTcp(layout, options);
// @ts-expect-error No outbound marker capability without explicit grant.
readonly.writeMarker(3);
// @ts-expect-error Endpoint is host fixed; remote setup cannot supply it.
await board.start({ host: "127.0.0.1" });
// @ts-expect-error No stimulation controls.
board.api.connection().startStimulation();
