export const pulsebitCounts = [
  -32768, -32767, -3, -2, -1, 0, 1, 2, 3, 32766, 32767,
];
export const pulsebitHeartRates = [0, 1, 65, 255, 256, 65535];
export function pulsebitIndexRow({
  year = 2026,
  month = 10,
  day = 29,
  hour = 12,
  minute = 34,
  second = 56,
  hr = 65535,
  userSlot = 2,
} = {}) {
  const b = Uint8Array.from({ length: 17 }, (_, i) => i + 100),
    d = new DataView(b.buffer);
  d.setUint16(0, year, true);
  b.set([month, day, hour, minute, second], 2);
  d.setUint16(7, hr, true);
  b[15] = userSlot;
  return b;
}
export function pulsebitRecording({
  counts = pulsebitCounts,
  heartRates = pulsebitHeartRates,
  result = 0x80000401,
  st = -32768,
} = {}) {
  const b = Uint8Array.from(
      { length: 44 + heartRates.length * 2 + counts.length * 2 },
      (_, i) => (i * 19 + 3) & 255,
    ),
    d = new DataView(b.buffer);
  d.setUint16(0, heartRates.length * 2, true);
  d.setUint32(2, counts.length * 2, true);
  d.setUint16(6, 65535, true);
  d.setInt16(8, st, true);
  d.setUint16(10, 65534, true);
  d.setUint16(12, 0x1234, true);
  d.setUint16(14, 0x5678, true);
  d.setUint32(16, result, true);
  b[20] = 255;
  b[21] = 254;
  d.setUint16(22, 0xfedc, true);
  heartRates.forEach((v, i) => d.setUint16(44 + i * 2, v, true));
  counts.forEach((v, i) =>
    d.setInt16(44 + heartRates.length * 2 + i * 2, v, true),
  );
  return b;
}
export const pulsebitOptions = (model = "Pulsebit") => ({
  profile: "pulsebit-sdk139-ecg44",
  model,
  checksum: "preserve",
});
export const pulsebitIndexOptions = (model = "Pulsebit") => ({
  profile: "pulsebit-sdk139-index17",
  model,
  checksum: "preserve",
});
export const pulsebitSource = {
  transport: "file",
  targetUserId: "fixture-owner",
  connectionId: "pulsebit-file",
  deviceId: "selected-recording",
};
