/** Original synthetic publisher contract; no vendor SDK, code or participant recordings. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "dsi-test",
  deviceId: "explicit-source",
  transport: "lsl",
};
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export const config = (uid) => ({
  uid,
  eeg: [
    { key: "channel:0", label: "C3" },
    { key: "channel:1", label: "C4" },
  ],
  triggers: [{ key: "channel:2", label: "TRG", bits: 8 }],
});
export function descriptor(uid = "dsi-fixture") {
  const channels = ["C3", "C4", "TRG", "AUX"].map((label, i) => ({
      key: `channel:${i}`,
      label,
      unit: "microvolts",
    })),
    name = "Original DSI profile source",
    sourceId = "random-publisher-id";
  return {
    id: uid,
    kind: "lsl",
    name,
    sampleRateHz: 300,
    clockId: `lsl-source:${uid}`,
    channels,
    metadata: {
      uid,
      sourceId,
      type: "EEG",
      format: "float32",
      libraryVersion: 11700,
      xml: `<?xml version="1.0"?><info><name>${escape(name)}</name><type>EEG</type><channel_count>4</channel_count><nominal_srate>300</nominal_srate><channel_format>float32</channel_format><source_id>${sourceId}</source_id><uid>${uid}</uid><version>1.10</version><hostname>original-host</hostname><desc><manufacturer>WearableSensing</manufacturer><channels>${channels.map((c) => `<channel><label>${c.label}</label><unit>microvolts</unit><type>EEG</type></channel>`).join("")}</channels><reference><label>A1/2+A2/2</label></reference></desc></info>`,
    },
  };
}
export function batch(d = descriptor(), sequence = 0, triggers = [0, 7, 7]) {
  return {
    source: { ...source },
    streamId: d.id,
    sequence,
    sampleRateHz: d.sampleRateHz,
    clockId: d.clockId,
    timestamps: Float64Array.of(12.5, 12.503, 12.506),
    channels: d.channels.map((c, i) => ({
      ...c,
      values: Float32Array.from(
        i === 2 ? triggers : i === 3 ? [99, 98, 97] : [1.25 + i, -2.5 - i, NaN],
      ),
    })),
    native: {
      bufferedSamples: 0,
      capacitySamples: 128,
      atCapacity: false,
      droppedSamples: null,
    },
  };
}
export class DsiTestConnection {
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
