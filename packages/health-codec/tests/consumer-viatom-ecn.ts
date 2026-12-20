import {
  createViatomEcn,
  createViatomEcnStream,
  viatomEcnDevice,
  viatomEcnStreamDevice,
  type ViatomEcnOptions,
  type ViatomEcnStreamOptions,
} from "../dist/local/viatom/ecn.js";
import { createHealthApi } from "../dist/api/index.js";
declare const options: ViatomEcnOptions;
const native = createViatomEcn(options);
await native.ready;
const model: 110 = native.metadata().sdkModelId;
const r = await native.read();
const unsigned: Uint8Array = r.data.wave.values,
  signed: Int8Array = r.data.wave.sdkSignedValues,
  rate: null = r.data.wave.sampleRateHz;
const diagnostic = await native.getDiagnosisResult();
const strings: readonly string[] | null = diagnostic.data.diagnoses;
void [model, unsigned, signed, rate, strings];
const board = createHealthApi({
  board: viatomEcnDevice(
    { ecg: true, events: true, activity: true, profile: true },
    options,
  ),
}).device("board");
await board.start({});
const ecg = await board.getEcg();
if (ecg.status === "ok") {
  const bytes: Uint8Array = ecg.data.ecg.values;
  void bytes;
}
const state = await board.getActivity();
if (state.status === "ok") {
  const duration: number = state.data.activity.durationRaw;
  void duration;
}
await board.api.connection().getCollectData();
// @ts-expect-error No native INFO or serial handshake exists for ECN.
native.getInfo();
// @ts-expect-error Readonly demand profile does not start a measurement.
native.startCollect();
// @ts-expect-error No established heart-rate layout.
viatomEcnDevice({ heartRate: true }, options);
// @ts-expect-error A selected getter set does not expose unselected metrics.
createHealthApi({ board: viatomEcnDevice({ ecg: true }, options) })
  .device("board")
  .getEvents();
// @ts-expect-error ECN cannot select an ER waveform calibration.
createViatomEcn({ ...options, calibration: "sdk-analog-ratio" });

declare const streamOptions: ViatomEcnStreamOptions;
const streamed = createViatomEcnStream(streamOptions);
await streamed.ready;
const ack = await streamed.startRtData();
const ackKind: "native-status-1" = ack.acknowledgement;
const controlName: "start-rt-data" = ack.control;
void controlName;
const packet = await streamed.read();
if (packet) {
  const bytes: Uint8Array = packet.data.wave.values;
  void bytes;
}
const queueBytes: number = streamed.stats().queuedBytes;
const streamBoard = createHealthApi({
  board: viatomEcnStreamDevice(
    { ecg: true, activity: true, profile: true },
    streamOptions,
  ),
}).device("board");
await streamBoard.start({});
await streamBoard.api.connection().startCollect();
const profile = await streamBoard.getProfile();
if (profile.status === "ok") {
  const p: "ecn-sdk139-stream" = profile.data.profile.profile;
  const receipt = profile.data.profile.controls.realtime;
  void [p, receipt];
}
void [ackKind, queueBytes];
// @ts-expect-error A pushed08 buffer cannot be correlated to a simultaneous08 demand query.
streamed.getCollectData();
// @ts-expect-error Readonly common handles expose no acquisition controls.
board.api.connection().startRtData();
// @ts-expect-error Demand and push profiles are distinct, with no fallback.
createViatomEcn(streamOptions);
// @ts-expect-error Startup effects require explicit true, not ambiguous false toggles.
createViatomEcnStream({ ...streamOptions, startup: { realtime: false } });
