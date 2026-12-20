// Synthetic standard EDF, assembled directly from fixed-width fields and signed LE16 counts.
// No vendor card/firmware capture and no production parser is used to generate expectations.
export const strSource = {
  targetUserId: "synthetic-owner",
  connectionId: "selected-card",
  deviceId: "host-selected-pap",
  transport: "file",
};
export function strFixture(
  signals = [
    {
      label: "Mask On",
      records: [
        [-1, 0, 1441],
        [5, 10, -1],
      ],
      unit: "min",
    },
    {
      label: "Mask Off",
      records: [
        [0, 1440, -1],
        [8, 15, -1],
      ],
      unit: "min",
    },
    { label: "Mask Events", records: [[3], [4]] },
    { label: "Mode", records: [[11], [16]] },
    {
      label: "Leak.50",
      records: [[0], [20]],
      unit: "L/s",
      physicalMin: 10,
      physicalMax: 110,
      digitalMin: -100,
      digitalMax: 100,
    },
    { label: "MaskPress.95", records: [[12], [14]], unit: "cmH2O" },
    { label: "Max PS", records: [[7], [8]], unit: "cmH2O" },
    { label: "Max PS", records: [[9], [10]], unit: "cmH2O" },
    {
      label: "Unknown",
      records: [
        [-32768, 0],
        [32767, -1],
      ],
      unit: "native",
    },
  ],
  options = {},
) {
  const n = signals.length,
    records = signals[0].records.length,
    headerBytes = 256 * (n + 1),
    samples = signals.reduce((sum, s) => sum + s.records[0].length, 0),
    bytes = new Uint8Array(headerBytes + 2 * samples * records);
  bytes.fill(32, 0, headerBytes);
  const encoder = new TextEncoder(),
    put = (at, width, value) => {
      const b = encoder.encode(String(value));
      if (b.length > width) throw Error("Fixture field too long");
      bytes.set(b, at);
    };
  for (const [at, width, value] of [
    [0, 8, "0"],
    [8, 80, "synthetic patient"],
    [88, 80, "synthetic STR;no vendor capture"],
    [168, 8, options.startDate ?? "01.10.26"],
    [176, 8, "10.22.33"],
    [184, 8, headerBytes],
    [236, 8, records],
    [244, 8, options.duration ?? 86400],
    [252, 4, n],
  ])
    put(at, width, value);
  let cursor = 256;
  for (const [width, field] of [
    [16, (s) => s.label],
    [80, () => "synthetic"],
    [8, (s) => s.unit ?? ""],
    [8, (s) => s.physicalMin ?? -32768],
    [8, (s) => s.physicalMax ?? 32767],
    [8, (s) => s.digitalMin ?? -32768],
    [8, (s) => s.digitalMax ?? 32767],
    [80, () => "native filter text"],
    [8, (s) => s.records[0].length],
    [32, () => "vendor reserved"],
  ]) {
    signals.forEach((s, i) => put(cursor + width * i, width, field(s)));
    cursor += n * width;
  }
  const view = new DataView(bytes.buffer);
  cursor = headerBytes;
  for (let r = 0; r < records; r++)
    for (const s of signals) {
      if (s.records[r].length !== s.records[0].length)
        throw Error("Fixture sample mismatch");
      for (const v of s.records[r]) {
        view.setInt16(cursor, v, true);
        cursor += 2;
      }
    }
  return bytes;
}
