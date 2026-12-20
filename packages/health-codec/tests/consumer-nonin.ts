import { createHealthApi } from "../dist/api/index.js";
import {
  noninDevice,
  decodeNoninPacket,
  type NoninPort,
  nonin7500Device,
  decodeNonin7500Line,
} from "../dist/local/nonin.js";
declare const port: NoninPort;
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "oem3",
  transport: "serial",
};
const sensor = createHealthApi({
  pulse: noninDevice(7, { source, openPort: () => port }),
}).device("pulse");
await sensor.start({});
const ppg = await sensor.getPpg();
if (ppg.status === "ok") {
  const samples: Uint16Array = ppg.data.ppg.samples;
  const encoding: "vendor-pleth-16bit" = ppg.data.ppg.encoding;
  const native: Uint8Array = ppg.raw.packet.raw;
  const status: boolean = ppg.data.ppg.statuses[0].outOfTrack;
  void [samples, encoding, native, status];
}
const pulse = await sensor.getHeartRate();
if (pulse.status === "ok") {
  const missing: boolean = pulse.data.heartRate.standard8.missing;
  const hold: number = pulse.data.heartRate.display4.value;
  void [missing, hold];
}
const compressed = createHealthApi({
  s: noninDevice(2, { source, openPort: () => port }),
}).device("s");
const compressedReading = await compressed.getPpg();
if (compressedReading.status === "ok") {
  const bytes: Uint8Array = compressedReading.data.ppg.samples;
  // @ts-expect-error Compressed format2 has no linear uint16 samples.
  const words: Uint16Array = compressedReading.data.ppg.samples;
  void [bytes, words];
}
const basic = createHealthApi({ s: noninDevice(1) }).device("s");
// @ts-expect-error Format1 does not produce PPG.
basic.getPpg();
const basicPacket = decodeNoninPacket(1, new Uint8Array([128, 75, 99]));
const rate: number = basicPacket.pulseRate.standard4.value;
// @ts-expect-error Format1 has no display/8-beat output.
basicPacket.pulseRate.display8;
// @ts-expect-error Exact published UART modes only.
noninDevice(3);
// @ts-expect-error Native tools live only under .api.
sensor.specific;
const exact = await sensor.api.connection().read();
const firmware: number = exact.packet.firmwareRevision;
void [rate, firmware];

const monitor = createHealthApi({
  m: nonin7500Device("7500FO", { source, openPort: () => port }),
}).device("m");
await monitor.start({});
const reading = await monitor.getHeartRate();
if (reading.status === "ok") {
  const optional: number | undefined = reading.data.heartRate.value;
  const validity: "not-transmitted" = reading.data.heartRate.validity;
  const units: "beats/min" = reading.data.heartRate.unit;
  const selected: "7500FO" = reading.raw.packet.model;
  void [optional, validity, units, selected];
}
const markers = await monitor.getEvents();
if (markers.status === "ok") {
  const code: string | number = markers.data.events[0].code.value;
  void code;
}
const line = decodeNonin7500Line("7500", new Uint8Array());
if (line.kind === "reading") {
  const nativeToken: string = line.oxygenSaturation.token;
  void nativeToken;
}
// @ts-expect-error7500 ASCII supplies no PPG waveform.
monitor.getPpg();
// @ts-expect-error An ASCII token has no documented OEM missing-sentinel flag.
if (reading.status === "ok") reading.data.heartRate.missing;
// @ts-expect-error Model selection is explicit and separately audited.
nonin7500Device("9560", { source, openPort: () => port });
// @ts-expect-error Host-pinned setup cannot retarget the model/participant/port.
monitor.start({ model: "7500" });
