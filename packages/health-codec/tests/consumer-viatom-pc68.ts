import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPc68,
  viatomPc68Device,
  viatomPc68RecordingDevice,
  type ViatomPc68Options,
  type ViatomPc68Frame,
} from "../dist/local/viatom/pc68.js";
declare const options: ViatomPc68Options;
const d = createHealthApi({
  ox: viatomPc68Device(
    { oxygenSaturation: true, ppg: true, events: true, profile: true },
    options,
  ),
}).device("ox");
await d.start({});
const s = await d.getOxygenSaturation();
if (s.status === "ok") {
  const voltage: number = s.data.oxygenSaturation.parameters.voltageVolts;
  const probe: boolean = s.data.oxygenSaturation.parameters.checkProbe;
  if (s.raw.kind === "pc68-data") {
    const raw: ViatomPc68Frame = s.raw.frame;
    const family: "pc68" = raw.family;
    void family;
  }
  void [voltage, probe];
}
const native = d.api.connection(),
  config = await native.getConfig(),
  time = await native.getTime(),
  beat = await native.heartbeat();
const threshold: number = config.data.pulseHighRaw,
  alert: boolean = config.data.alert;
const year: "uint16-be" = time.data.calendar.yearEncoding,
  enabled: boolean = beat.data.parametersEnabled;
void [threshold, alert, year, enabled];
const files = await native.listFiles();
const complete: true = files.complete,
  calendar: number = files.entries[0].calendar.year;
void [complete, calendar];
const file = await native.readFile(files.entries[0].index);
const completion: "declared-byte-count" = file.completion,
  bytes: Uint8Array = file.bytes;
void [completion, bytes];
const stored = createHealthApi({
  recording: viatomPc68RecordingDevice(
    { oxygenSaturation: true, heartRate: true, profile: true },
    { native: { ...options, fileIndex: 0 } },
  ),
}).device("recording");
await stored.start({});
const hr = await stored.getHeartRate();
if (hr.status === "ok") {
  const values: Uint8Array = hr.data.heartRate.values;
  const basis: "record-index" = hr.data.heartRate.clockBasis;
  void [values, basis];
}
const receipt = stored.api.connection().acquisition();
if (receipt) {
  const count: number = receipt.download.declaredSamples;
  const source: "pc68-sdk139" = receipt.metadata.profile;
  void [count, source];
}
// @ts-expect-error Stored byte-pair files do not contain a PPG trace.
stored.getPpg();
// @ts-expect-error Only selected live methods appear in hints.
d.getHeartRate();
// @ts-expect-error No manufactured ECG API.
d.getEcg();
// @ts-expect-error Serial reply pin is required.
createViatomPc68({ ...options, expectedSerialPayload: undefined });
// @ts-expect-error PC66 is a separate reviewed model policy.
createViatomPc68({ ...options, model: "PC-66B" });
// @ts-expect-error One canonical native property.
d.specific;
