import { telemedChannelDevice } from "health-codec/files/telemed";
export function createDevices() {
  const bytes = new Uint8Array(92),
    d = new DataView(bytes.buffer);
  bytes.set(new TextEncoder().encode("CH0001"));
  [0, 25, 1, 1, 1, 16, 2, 0, 0, 0, 1, 0].forEach((n, i) =>
    d.setInt32(6 + i * 4, n, true),
  );
  d.setInt16(90, -32768, true);
  return {
    channel: {
      setup: {},
      device: telemedChannelDevice({ open: () => ({ input: bytes }) }),
    },
  };
}
