/** Original synthetic mobile/Kotlin outlet schema;no vendor SDK/code/recording. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "brainaccess-test",
  deviceId: "selected-source",
  transport: "lsl",
};
export const config = (uid = "brainaccess-fixture", extra = {}) => ({
  uid,
  sourceId: "app-lifetime-random-id",
  eeg: ["C3", "C4"],
  accelerometer: true,
  gyroscope: true,
  ...extra,
});
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function descriptor(c = config()) {
  const rows = c.eeg.map((label) => ({
    label,
    unit: "microvolt",
    type: "EEG",
  }));
  if (c.accelerometer)
    for (const axis of ["x", "y", "z"])
      rows.push({ label: "Accel_" + axis, unit: "m/s^2", type: "Accel" });
  if (c.gyroscope)
    for (const axis of ["x", "y", "z"])
      rows.push({ label: "Gyro_" + axis, unit: "deg/s", type: "Gyroscope" });
  for (const label of c.eeg)
    rows.push({ label: "contact_" + label, unit: "value", type: "contact" });
  const name = "BrainAccess Original Source",
    channels = rows.map((r, i) => ({
      key: `channel:${i}`,
      label: r.label,
      unit: r.unit,
    })),
    rate = c.sampleRateHz ?? 250;
  return {
    id: c.uid,
    kind: "lsl",
    name,
    sampleRateHz: rate,
    clockId: `lsl-source:${c.uid}`,
    channels,
    metadata: {
      uid: c.uid,
      sourceId: c.sourceId,
      type: "EEG",
      format: "float32",
      libraryVersion: 11700,
      xml: `<?xml version="1.0"?><info><name>${escape(name)}</name><type>EEG</type><channel_count>${rows.length}</channel_count><nominal_srate>${rate}</nominal_srate><channel_format>float32</channel_format><source_id>${escape(c.sourceId)}</source_id><uid>${escape(c.uid)}</uid><desc><manufacturer>Neurotechnology</manufacturer><output_mode>${c.outputMode ?? "normal"}</output_mode><channels>${rows.map((r) => `<channel><label>${escape(r.label)}</label><unit>${escape(r.unit)}</unit><type>${r.type}</type></channel>`).join("")}</channels><extension><note>opaque</note><note>preserved</note></extension></desc></info>`,
    },
    fixtureRows: rows,
  };
}
export function batch(d = descriptor(), sequence = 0) {
  return {
    source: { ...source },
    streamId: d.id,
    sequence,
    sampleRateHz: d.sampleRateHz,
    clockId: d.clockId,
    timestamps: Float64Array.of(12.5, 12.499, 12.499),
    channels: d.channels.map((c, i) => ({
      ...c,
      values: Float32Array.from(
        d.fixtureRows[i].type === "contact"
          ? i % 2
            ? [0, 0, 1]
            : [1, 1, 0]
          : [1.25 + i, -2.5 - i, NaN],
      ),
    })),
    native: {
      bufferedSamples: 0,
      capacitySamples: 128,
      atCapacity: true,
      droppedSamples: null,
    },
  };
}
export class BrainAccessTestConnection {
  closed = false;
  pulls = 0;
  closeCalls = 0;
  constructor(d = descriptor(), batches = [batch(d)]) {
    this.descriptor = d;
    this.source = { ...source };
    this.ready = Promise.resolve({ descriptors: [d] });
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
