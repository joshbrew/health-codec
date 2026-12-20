import assert from "node:assert/strict";
import {
  encodeDatexPhysiologyRequest as ph,
  encodeDatexWaveformRequest as wave,
  decodeDatexRequest,
  createDatexFramer,
  datexSerialSettings,
} from "health-codec/clinical/datex";
const profile = "datex-dri-40byte",
  p = ph({
    profile,
    driLevel: 9,
    recordType: 1,
    intervalSeconds: -1,
    classMask: 14,
  }),
  w = wave({ profile, driLevel: 9, requestType: 1, waveformIds: [0] });
for (const e of [p, w]) {
  const f = createDatexFramer({ profile });
  assert.deepEqual(f.push(e.serial)[0].record.raw, e.record);
  f.finish();
}
assert.equal(decodeDatexRequest(p.record, { profile }).intervalSeconds, -1);
assert.equal(decodeDatexRequest(w.record, { profile }).requestType, 1);
assert.equal(datexSerialSettings.flowControl, "hardware");
assert.equal(Object.isFrozen(datexSerialSettings), true);
console.log(
  JSON.stringify({
    nativeRequestCodecs: true,
    canonicalSerialFraming: true,
    signedInterval: true,
    nativeWaveStopWord: true,
    immutableUartSettings: true,
    networkOrDeviceOpened: false,
    physicalHardware: false,
  }),
);
