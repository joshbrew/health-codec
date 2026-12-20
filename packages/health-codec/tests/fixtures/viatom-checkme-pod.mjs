import { nativeCheckme } from "./viatom-checkme-le-native.mjs";
import { gattFixture } from "./viatom.mjs";
export const podPins = {
  SN: "SYNTHETIC-POD",
  Model: "CheckmePod-fixture",
  SoftwareVer: "1.4.1-fixture",
  FileVer: "1",
  SPCPVer: "1",
  BranchCode: "POD_TEST01",
};
export const podLogOptions = {
  profile: "checkme-pod-oxit17-v1",
  checksum: "preserve",
};
export function podLive({
  heartRate = 65535,
  saturation = 65535,
  temperature = 65535,
  flags = 255,
  samples = [-32768, -1, 0, 1, 32767],
  extra = 0,
  declared = samples.length,
} = {}) {
  const b = new Uint8Array(22 + samples.length * 2 + extra),
    d = new DataView(b.buffer);
  d.setUint16(0, heartRate, true);
  d.setUint16(2, saturation, true);
  b[4] = 255;
  d.setUint16(5, temperature, true);
  b.set([flags, 255, 254, 253, 173, 174, 175, 176, 177, 178, 179, 180, 181], 7);
  d.setUint16(20, declared, true);
  samples.forEach((n, i) => d.setInt16(22 + 2 * i, n, true));
  return b;
}
export function podLog({ count = 3 } = {}) {
  const b = new Uint8Array(count * 17),
    d = new DataView(b.buffer);
  for (let i = 0; i < count; i++) {
    const p = i * 17;
    d.setUint16(p, i < 2 ? 2024 : 65535, true);
    b.set([2, 29, 23, 59, 59], p + 2);
    b.set([i < 2 ? 17 : 254, i < 2 ? 0 : 255, i < 2 ? 0 : 255, 255], p + 7);
    d.setUint16(p + 11, i < 2 ? 0 : 65535, true);
    b.set([181, 182, 183, 184], p + 13);
  }
  return b;
}
export function podNative({
  live = podLive(),
  info = {},
  files = { "oxi_T.dat": podLog() },
  ...options
} = {}) {
  const peer = nativeCheckme({
    ...options,
    info: { ...podPins, ...info },
    files,
    respond: (q) => (q.command === 32 ? live : undefined),
  });
  return {
    ...peer,
    options: {
      ...peer.options,
      profile: "checkme-pod-classic-v1",
      expectedInfo: { ...podPins },
    },
  };
}
export function podGatt(protocol, options = {}) {
  const peer = podNative(options),
    g = gattFixture("oxy", protocol, { peer }),
    { openLink, ...rest } = peer.options;
  return {
    ...peer,
    device: g.device,
    requested: g.requested,
    options: { ...rest, device: g.device },
  };
}
