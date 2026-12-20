import { createHealthApi } from "../dist/api/index.js";
import {
  openNeuroelectricsTcp,
  neuroelectricsTcpSourceDevice,
  type NeuroelectricsTcpOptions,
} from "../dist/local/neuroelectrics-tcp.js";
declare const readonlyOptions: NeuroelectricsTcpOptions;
declare const writeOptions: NeuroelectricsTcpOptions<true>;
const layout = {
  eeg: [{ label: "C3" }],
  markers: true,
  sampleRateHz: 500,
} as const;
const board = createHealthApi({
  board: neuroelectricsTcpSourceDevice(layout, {
    connect: (_: Record<string, never>) =>
      openNeuroelectricsTcp(layout, writeOptions),
  }),
}).device("board");
await board.start({});
const result = await board.getEeg();
if (result.status === "ok") {
  const value: Int32Array = result.data.eeg.channels[0].values;
  const raw: Uint8Array = result.raw.packet.bytes;
  const missing: "not-observable" = result.data.eeg.sourceLoss;
  void [value, raw, missing];
}
await board.getEvents();
const receipt = await board.api.connection().writeMarker(42);
const ack: false = receipt.nicAcknowledged;
void ack;
const readonlySession = await openNeuroelectricsTcp(layout, readonlyOptions);
// @ts-expect-error No outbound marker capability without the explicit grant.
readonlySession.writeMarker(5);
const noEvents = createHealthApi({
  board: neuroelectricsTcpSourceDevice(
    { ...layout, markers: false },
    {
      connect: () =>
        openNeuroelectricsTcp({ ...layout, markers: false }, readonlyOptions),
    },
  ),
}).device("board");
// @ts-expect-error Marker getter requires explicit trailing marker words.
noEvents.getEvents();
// @ts-expect-error NIC TCP does not transmit accelerometer rows.
board.getAccelerometer();
// @ts-expect-error No stimulation controls are exposed by this transport.
board.api.connection().startStimulation();
