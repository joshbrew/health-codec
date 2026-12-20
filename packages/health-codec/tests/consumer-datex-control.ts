import {
  encodeDatexPhysiologyRequest,
  encodeDatexWaveformRequest,
  decodeDatexRequest,
  datexSerialSettings,
  type DatexEncodedRecord,
} from "health-codec/clinical/datex";
import {
  openSerialBytePort,
  type SerialPortLike,
} from "health-codec/local/serial-port";
const p: DatexEncodedRecord = encodeDatexPhysiologyRequest({
  profile: "datex-dri-40byte",
  driLevel: 9,
  recordType: 1,
  intervalSeconds: 5,
  classMask: 14,
});
const d = decodeDatexRequest(p.record, { profile: "datex-dri-40byte" });
if (d.kind === "physiology-request") {
  const interval: number = d.intervalSeconds;
  void interval;
} else {
  const types: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ] = d.typeCodes;
  void types;
}
declare const native: SerialPortLike;
const port = openSerialBytePort(native, {
  ...datexSerialSettings,
  timeoutMs: 1000,
});
void port;
encodeDatexPhysiologyRequest({
  profile: "datex-dri-40byte",
  driLevel: 9,
  // @ts-expect-error The native physiological request type is1through4.
  recordType: 0,
  intervalSeconds: 5,
  classMask: 14,
});
encodeDatexWaveformRequest({
  profile: "datex-dri-40byte",
  driLevel: 9,
  // @ts-expect-error The selected native waveform request word is0/1/2.
  requestType: 3,
  waveformIds: [8],
});
