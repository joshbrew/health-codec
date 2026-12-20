/** Original synthetic source contract; no vendor code, recordings or runtime dependencies. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "mentalab-test",
  deviceId: "selected-source",
  transport: "lsl",
};
export const config = (kind = "exg", extra = {}) => ({
  uid: `mentalab-${kind}`,
  deviceName: "Explore_Test",
  kind,
  ...(kind === "exg"
    ? { channelNames: ["C3", "C4"], sampleRateHz: 250, eeg: [0, 1] }
    : kind === "orientation"
      ? { channelCount: 13 }
      : {}),
  ...extra,
});
const names = [
    "ax",
    "ay",
    "az",
    "gx",
    "gy",
    "gz",
    "mx",
    "my",
    "mz",
    "quat_w",
    "quat_x",
    "quat_y",
    "quat_z",
  ],
  units = [
    "mg",
    "mg",
    "mg",
    "mdps",
    "mdps",
    "mdps",
    "mgauss",
    "mgauss",
    "mgauss",
    "1",
    "1",
    "1",
    "1",
  ];
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function descriptor(c = config()) {
  const markers = c.kind === "markers",
    orientation = c.kind === "orientation",
    type = markers ? "Markers" : orientation ? "ORN" : "ExG",
    format = markers ? "string" : "float32",
    rows = markers
      ? []
      : (orientation ? names : c.channelNames).map((name, i) => ({
          name,
          unit: orientation ? units[i] : "uV",
          type,
        })),
    count = markers ? 1 : orientation ? c.channelCount : rows.length,
    rate = markers ? 0 : orientation ? 20 : c.sampleRateHz,
    name = c.deviceName + (markers ? "_Marker" : orientation ? "_ORN" : "_ExG"),
    sourceId =
      c.deviceName + (markers ? "_Markers" : orientation ? "_ORN" : "_ExG");
  return {
    id: c.uid,
    kind: "lsl",
    name,
    sampleRateHz: rate,
    clockId: `lsl-source:${c.uid}`,
    channels: Array.from({ length: count }, (_, i) => ({
      key: `channel:${i}`,
      label: markers ? "Channel 1" : rows[i].name,
      unit: markers ? "unknown" : rows[i].unit,
    })),
    metadata: {
      uid: c.uid,
      sourceId,
      type,
      format,
      libraryVersion: 11707,
      xml: `<info><name>${escape(name)}</name><type>${type}</type><channel_count>${count}</channel_count><nominal_srate>${rate}</nominal_srate><channel_format>${format}</channel_format><source_id>${escape(sourceId)}</source_id><uid>${escape(c.uid)}</uid><desc>${markers ? "" : `<manufacturer>Mentalab</manufacturer><channels>${rows.map((r) => `<channel><name>${escape(r.name)}</name><unit>${r.unit}</unit><type>${r.type}</type></channel>`).join("")}</channels>`}</desc></info>`,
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
      values:
        d.metadata.format === "string"
          ? ["sw_7", "sw_7", "日本語🙂"]
          : Float32Array.of(i + 1.25, -i - 2.5, NaN),
    })),
    native: {
      bufferedSamples: 0,
      capacitySamples: 128,
      atCapacity: true,
      droppedSamples: null,
    },
  };
}
export class MentalabTestConnection {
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
  async nativeLog() {
    return { count: this.pulls };
  }
}
