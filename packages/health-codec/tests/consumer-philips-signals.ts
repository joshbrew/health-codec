import { createHealthApi } from "../dist/api/index.js";
import {
  philipsSignalsDevice,
  connectPhilipsSignals,
  createPhilipsCard,
  philipsSignalProfiles,
  type PhilipsSignalBatch,
  type PhilipsSignalProfile,
  type PhilipsPulseSeries,
} from "../dist/files/philips-pap.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "file",
  deviceId: "selected-pap",
  transport: "file",
};
const devices = createHealthApi({
  flow: philipsSignalsDevice("waveform", "f5v3", {
    source,
    expected: { fileVersion: 3 } as const,
    open: () => ({ input: bytes }),
  }),
  oxi: philipsSignalsDevice("oximetry", "f0v6", {
    source,
    open: () => ({ input: bytes }),
  }),
});
const flow = devices.device("flow");
await flow.start(undefined);
const r = await flow.getRespiration();
if (r.status === "ok" && r.data.respiration) {
  const samples: Int8Array = r.data.respiration.digital;
  const values: Float64Array = r.data.respiration.values;
  const unit: "L/min" = r.data.respiration.unit;
  const gain: 0.125 = philipsSignalProfiles.f5v3.pressureGain;
  const family: 5 = r.raw.chunk!.header.family;
  const version: 3 = r.raw.chunk!.header.fileVersion;
  const extension: 5 = r.raw.chunk!.header.extension;
  const absent: null = r.data.respiration.present;
  const elapsed: null = r.data.respiration.timing.verifiedElapsedSeconds;
  void [
    samples,
    values,
    unit,
    gain,
    family,
    version,
    extension,
    absent,
    elapsed,
  ];
}
const p = await flow.getPressure();
if (p.status === "ok" && p.data.pressure) {
  const unsigned: Uint8Array = p.data.pressure.digital;
  const unit: "cmH2O" = p.data.pressure.unit;
  void [unsigned, unit];
}
const profile = await flow.getProfile();
if (profile.status === "ok" && profile.data.profile) {
  const kind: "waveform" = profile.data.profile.format;
  const selected: "f5v3" = profile.data.profile.profile;
  const signed: Int8Array = profile.data.profile.channels.flow.digital;
  void [kind, selected, signed];
}
// @ts-expect-error This file has flow/pressure,not optical PPG.
flow.getPpg();
// @ts-expect-error Oximetry getters belong to the selected oximetry adapter.
flow.getHeartRate();
const oxi = devices.device("oxi");
await oxi.start(undefined);
const h = await oxi.getHeartRate();
if (h.status === "ok" && h.data.heartRate) {
  const pulse: PhilipsPulseSeries = h.data.heartRate;
  const present: Uint8Array = pulse.present;
  const unit: "bpm" = pulse.unit;
  const ext: 6 = h.raw.chunk!.header.extension;
  void [present, unit, ext];
}
const o = await oxi.getOxygenSaturation();
if (o.status === "ok" && o.data.oxygenSaturation) {
  const flags: Uint8Array = o.data.oxygenSaturation.outsideExpectedRange;
  const unit: "%" = o.data.oxygenSaturation.unit;
  void [flags, unit];
}
// @ts-expect-error Selected oximetry does not infer pressure/sleep.
oxi.getPressure();
// @ts-expect-error One canonical native tools property.
oxi.specific;
const native = connectPhilipsSignals(
  "waveform",
  "f3v6",
  undefined,
  { source, open: () => ({ input: bytes }) },
  new AbortController().signal,
);
await native.ready;
const f: 3 | undefined = native.metadata().firstHeader?.family;
const fv: 6 | undefined = native.metadata().firstHeader?.familyVersion;
const card = createPhilipsCard(
  [
    {
      path: "P0/00000010.006",
      size: bytes.length,
      open: () => ({ input: bytes }),
    },
  ],
  { source },
);
const cardDevice = createHealthApi({
  oxi: card.signalsDevice("P0/00000010.006", "oximetry", "f0v6", {
    expected: { fileVersion: 2 } as const,
  }),
}).device("oxi");
const c = await cardDevice.getHeartRate();
if (c.status === "ok" && c.raw.chunk) {
  const version: 2 = c.raw.chunk.header.fileVersion;
  void version;
}
declare const batch: PhilipsSignalBatch;
if (batch.format === "waveform") {
  const flow: Int8Array = batch.channels.flow.digital;
  void flow;
} else {
  const present: Uint8Array = batch.channels.pulse.present;
  void present;
}
// @ts-expect-error Only audited source-format profiles.
const invalid: PhilipsSignalProfile = "f9v9";
void [f, fv, invalid];
await native.close();
