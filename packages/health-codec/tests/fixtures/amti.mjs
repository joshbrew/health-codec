export const source = {
  targetUserId: "authorized-person",
  connectionId: "amti-recording",
  deviceId: "selected-recording",
  transport: "file",
};
export const options = { profile: "bsf105-968-948-le", source };
export function bsf({ instruments = 1, channels = 6, rows = 3 } = {}) {
  const offset = 972 + 948 * instruments,
    bytes = new Uint8Array(offset + rows * instruments * channels * 8),
    v = new DataView(bytes.buffer);
  v.setInt32(0, 105, true);
  v.setInt32(4, 968, true);
  v.setInt32(8, 1, true);
  v.setInt32(12, instruments - 1, true);
  const text = (at, s) => {
    for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i);
  };
  text(16, "Doe, Zoë  ");
  bytes[16 + 11] = 0x80;
  text(116, "01/02/2003");
  text(128, "raw-date");
  v.setFloat64(140, 123.5, true);
  v.setFloat64(148, 66.75, true);
  text(156, "X");
  v.setInt32(160, 7, true);
  v.setFloat64(164, rows / 500, true);
  v.setInt32(212, 500, true);
  v.setInt32(968, 1, true);
  bytes[208] = 0xa5;
  bytes[966] = 0x5a;
  for (let j = 0; j < instruments; j++) {
    const a = 972 + j * 948;
    v.setInt32(a, 948, true);
    v.setInt32(a + 4, 100 + j, true);
    v.setInt32(a + 8, 10 + j, true);
    text(a + 12, "fixture-" + j);
    v.setInt32(a + 32, channels, true);
    v.setInt32(a + 44, j * channels, true);
    v.setInt32(a + 48, (j + 1) * channels - 1, true);
    v.setFloat32(a + 52, 12.5 + j, true);
    v.setFloat32(a + 56, 8.25 + j, true);
    for (const at of [60, 72, 328, 392, 404, 532, 660]) {
      const n = [60, 392].includes(at) ? 3 : at === 328 ? 16 : 32;
      for (let k = 0; k < n; k++)
        v.setFloat32(a + at + k * 4, j + 0.25 + k, true);
    }
    for (let k = 0; k < 32; k++) {
      v.setInt32(a + 200 + k * 4, j * 32 + k, true);
      v.setInt32(a + 808 + k * 4, -k, true);
    }
    v.setInt32(a + 936, 500, true);
  }
  for (let n = 0; n < rows * channels * instruments; n++)
    v.setFloat64(offset + n * 8, n + 0.125, true);
  if (rows * channels * instruments >= 4) {
    v.setFloat64(offset, -0, true);
    v.setBigUint64(offset + 8, 0x7ff8000000001234n, true);
    v.setFloat64(offset + 16, Infinity, true);
    v.setFloat64(offset + 24, -Infinity, true);
  }
  return bytes;
}
