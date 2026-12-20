import { createHealthApi } from "../dist/api/index.js";
import {
  neuroelectricsLslSourceDevice,
  type NeuroelectricsLslConfig,
  type NeuroelectricsLslConnection,
} from "../dist/local/neuroelectrics-lsl.js";
declare const eegConfig: Extract<NeuroelectricsLslConfig, { kind: "eeg" }>;
declare const eventConfig: Extract<NeuroelectricsLslConfig, { kind: "events" }>;
declare const motionConfig: Extract<
  NeuroelectricsLslConfig,
  { kind: "accelerometer" }
>;
declare const qualityConfig: Extract<
  NeuroelectricsLslConfig,
  { kind: "quality" }
>;
declare function connect(
  _: Record<string, never>,
  signal: AbortSignal,
): NeuroelectricsLslConnection;
const a = createHealthApi({
  eeg: neuroelectricsLslSourceDevice(eegConfig, { connect }),
  events: neuroelectricsLslSourceDevice(eventConfig, { connect }),
  motion: neuroelectricsLslSourceDevice(motionConfig, { connect }),
  quality: neuroelectricsLslSourceDevice(qualityConfig, { connect }),
});
const eeg = await a.device("eeg").getEeg();
if (eeg.status === "ok") {
  const row: Float32Array = eeg.raw.batch.channels[0].values;
  void row;
}
const event = await a.device("events").getEvents();
if (event.status === "ok") {
  const codes: Int32Array = event.raw.batch.channels[0].values;
  const code: string | number = event.data.events[0].code.value;
  void [codes, code];
}
const motion = await a.device("motion").getAccelerometer();
if (motion.status === "ok") {
  const x: Float32Array = motion.data.accelerometer.x;
  void x;
}
const quality = await a.device("quality").getProfile();
if (quality.status === "ok") {
  const data: Float32Array = quality.data.profile.channels[0].values;
  void data;
}
// @ts-expect-error EEG outlet does not include accelerometry.
a.device("eeg").getAccelerometer();
// @ts-expect-error An irregular marker outlet does not publish EEG.
a.device("events").getEeg();
// @ts-expect-error Native signal quality is not impedance or stimulation control.
a.device("quality").api.connection().startStimulation();
