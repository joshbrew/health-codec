/** Original synthetic TMSi publisher profile; no vendor code, SDK or participant data. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "tmsi-test",
  deviceId: "selected-source",
  transport: "lsl",
};
export const config = (uid = "tmsi-fixture") => ({
  uid,
  sourceId: "tmsi-123456",
  eeg: [{ key: "channel:0", label: "C3", unit: "uV" }],
  emg: [{ key: "channel:1", label: "BIP1", unit: "uV" }],
});
export const rows = [
  { label: "C3", unit: "uV", type: "EEG" },
  { label: "BIP1", unit: "uV", type: "-" },
  { label: "CREF", unit: "uV", type: "-" },
  { label: "STATUS", unit: "-", type: "STATUS" },
  { label: "COUNTER", unit: "-", type: "COUNTER" },
  { label: "AUX", unit: "mV", type: "-" },
];
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function descriptor(uid = "tmsi-fixture") {
  const name = "Original TMSi profile source",
    sourceId = "tmsi-123456",
    channels = rows.map((c, i) => ({
      key: `channel:${i}`,
      label: c.label,
      unit: c.unit,
    }));
  return {
    id: uid,
    kind: "lsl",
    name,
    sampleRateHz: 2048,
    clockId: `lsl-source:${uid}`,
    channels,
    metadata: {
      uid,
      sourceId,
      type: "EEG",
      format: "float32",
      libraryVersion: 11700,
      xml: `<?xml version="1.0"?><info><name>${escape(name)}</name><type>EEG</type><channel_count>6</channel_count><nominal_srate>2048</nominal_srate><channel_format>float32</channel_format><source_id>${sourceId}</source_id><uid>${uid}</uid><version>1.10</version><hostname>original-host</hostname><desc><manufacturer>TMSi</manufacturer><channels>${rows.map((c, i) => `<channel><label>${escape(c.label)}</label><index>${i}</index><unit>${escape(c.unit)}</unit><type>${c.type}</type></channel>`).join("")}</channels><synchronization><offset_mean>0.0335</offset_mean><offset_std>0.0008</offset_std></synchronization><custom><note>opaque</note><note>retained</note></custom></desc></info>`,
    },
  };
}
export function batch(d = descriptor(), sequence = 0) {
  const values = [
    [1.25, -2.5, NaN],
    [2, -4, Infinity],
    [0, 0, 0],
    [65535, 65535, 0],
    [16777216, 16777216, 16777218],
    [0.1, 0.2, 0.3],
  ];
  return {
    source: { ...source },
    streamId: d.id,
    sequence,
    sampleRateHz: d.sampleRateHz,
    clockId: d.clockId,
    timestamps: Float64Array.of(12.5, 12.499, 12.499),
    channels: d.channels.map((c, i) => ({
      ...c,
      values: Float32Array.from(values[i]),
    })),
    native: {
      bufferedSamples: 0,
      capacitySamples: 128,
      atCapacity: true,
      droppedSamples: null,
    },
  };
}
export class TmsiTestConnection {
  closed = false;
  closeCalls = 0;
  pulls = 0;
  constructor(d = descriptor(), batches = [batch(d)]) {
    this.descriptor = d;
    this.ready = Promise.resolve({ descriptors: [d] });
    this.source = { ...source };
    this.batches = [...batches];
  }
  async read() {
    this.pulls++;
    return this.batches.length ? this.batches.shift() : null;
  }
  async close() {
    this.closed = true;
    this.closeCalls++;
    return { forced: false };
  }
  async clockCorrection() {
    return { offsetSeconds: 0.1, sourceClockId: this.descriptor.clockId };
  }
}
