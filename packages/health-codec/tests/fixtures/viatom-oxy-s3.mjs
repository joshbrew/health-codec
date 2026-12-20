import { fixture, info, reply } from "./viatom.mjs";
import { rawPpgPayload } from "./viatom-raw-ppg.mjs";
const put = (b, p, v, n) => {
  for (let i = 0; i < n; i++)
    b[p + i] = Math.floor((v < 0 ? v + 2 ** (n * 8) : v) / 256 ** i) % 256;
};
export function s3Parameters(long = true) {
  const b = new Uint8Array(long ? 80 : 15);
  put(b, 0, 0xffffffff, 4);
  b.set([2, 1, 97, 13, 255, 255, 255, 42, 2, 85, 228], 4);
  if (long) {
    for (let i = 0; i < 6; i++) put(b, 28 + i * 4, 0x80000000 + i, 4);
    b[52] = 255;
    b[68] = 254;
    b[69] = 253;
    b[79] = 249;
  }
  return b;
}
export function s3Wave(values = [156, 10, 156, 20, 246], offset = 0xffffffff) {
  const b = new Uint8Array(6 + values.length);
  put(b, 0, offset, 4);
  put(b, 4, values.length, 2);
  b.set(values, 6);
  return b;
}
export function s3Accelerometer(
  rows = [
    [-32768, 32767, -1],
    [0, 1, -2],
  ],
) {
  const b = new Uint8Array(2 + rows.length * 6);
  put(b, 0, rows.length, 2);
  rows.forEach((r, i) => r.forEach((v, j) => put(b, 2 + i * 6 + j * 2, v, 2)));
  return b;
}
export function s3Payload(command) {
  return command === 17
    ? s3Parameters()
    : command === 18
      ? s3Wave()
      : command === 19
        ? rawPpgPayload()
        : s3Accelerometer();
}
export const allS3Streams = () => ({
  parameters: true,
  wave: true,
  ppg: true,
  accelerometer: true,
});
export function s3Peer(options = {}) {
  const p = fixture("oxy2", {
    ...options,
    respond: (q) =>
      options.respond?.(q) ?? (q.command === 16 ? Uint8Array.of(7) : undefined),
  });
  return {
    ...p,
    options: {
      profile: "oxy-s3-sdk139-plaintext",
      model: "BBSM S3",
      source: p.options.source,
      expectedDeviceId: "selected",
      expectedInfoPayload: info("oxy2"),
      responseCounter: "echo-request",
      openLink: p.options.openLink,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
    emit(
      command,
      payload = s3Payload(command),
      { sequence = 203, status = 1, fragment = 3 } = {},
    ) {
      const b = reply("oxy2", command, sequence, payload, status);
      for (let i = 0; i < b.length; i += fragment)
        p.state.notifications(b.slice(i, i + fragment));
    },
  };
}
