export const source = {
  targetUserId: "owner",
  connectionId: "recording",
  deviceId: "selected-plate",
  transport: "file",
};
export const options = { profile: "observed-dll1-planar-f32-le", source };
export function dat({ rows = 3, channels = 8, rate = 100, mutate } = {}) {
  const generalText = Uint8Array.from([0x41, 0xe9, 0x20]),
    strings = ["Plate", "9286AA", "fixture"],
    amps = ["-", "Integrated", "-"];
  const deviceOffset = 122 + generalText.length,
    deviceLength =
      64 +
      strings.reduce((n, s) => n + 1 + s.length, 0) +
      92 +
      amps.reduce((n, s) => n + 1 + s.length, 0) +
      368,
    dataOffset = deviceOffset + deviceLength;
  const bytes = new Uint8Array(dataOffset + rows * channels * 4),
    v = new DataView(bytes.buffer),
    i = (at, n) => v.setInt32(at, n, true),
    f = (at, n) => v.setFloat64(at, n, true);
  i(0, 2);
  i(16, 1);
  i(20, 3);
  i(28, 111);
  i(32, 222);
  i(36, 333);
  i(66, channels);
  i(70, rows);
  i(78, 16);
  f(82, rate);
  v.setUint16(120, generalText.length, true);
  bytes.set(generalText, 122);
  i(deviceOffset + 12, channels);
  i(deviceOffset + 16, rows);
  i(deviceOffset + 24, 16);
  f(deviceOffset + 28, rate);
  let at = deviceOffset + 64;
  const string = (s) => {
    bytes[at++] = s.length;
    for (const c of s) bytes[at++] = c.charCodeAt(0);
  };
  strings.forEach(string);
  i(at, 0);
  i(at + 4, rows - 1);
  f(at + 20, 400);
  f(at + 28, 600);
  f(at + 76, -22);
  f(at + 84, -22);
  at += 92;
  amps.forEach(string);
  f(at, 5);
  for (let j = 0; j < 16; j++) {
    f(at + 8 + j * 8, j + 0.25);
    f(at + 136 + j * 8, j + 100.5);
  }
  bytes[at + 367] = 0xa7;
  for (let ch = 0; ch < channels; ch++)
    for (let row = 0; row < rows; row++)
      v.setFloat32(
        dataOffset + (ch * rows + row) * 4,
        ch * 100 + row + 0.25,
        true,
      );
  if (rows > 0) {
    v.setUint32(dataOffset, 0x80000000, true);
    if (channels > 1) v.setUint32(dataOffset + rows * 4, 0x7fc12345, true);
    if (channels > 2) v.setFloat32(dataOffset + rows * 8, Infinity, true);
  }
  mutate?.({ bytes, v, deviceOffset, dataOffset });
  return bytes;
}
