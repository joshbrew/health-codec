import { nativeCheckme } from "./viatom-checkme-le-native.mjs";
import { gattFixture } from "./viatom.mjs";
import { pulsebitIndexRow, pulsebitRecording } from "./viatom-pulsebit.mjs";
export const pulsebitName = "20261029123456";
export const pulsebitPins = {
  SN: "SYNTHETIC-PULSEBIT",
  Model: "Pulsebit-fixture",
  SoftwareVer: "1.3.9-fixture",
  FileVer: "1",
  SPCPVer: "1",
  BranchCode: "fixture-branch",
};
export function nativePulsebit({
  model = "Pulsebit",
  files,
  info,
  ...extra
} = {}) {
  const f = nativeCheckme({
    ...extra,
    files: files ?? {
      "1dlc.dat": Uint8Array.from([
        ...pulsebitIndexRow(),
        ...pulsebitIndexRow({ userSlot: 1 }),
      ]),
      [pulsebitName]: pulsebitRecording(),
    },
    info: { ...pulsebitPins, ...info },
  });
  return {
    ...f,
    options: {
      ...f.options,
      profile: "pulsebit-classic-sdk139",
      model,
      expectedInfo: { ...pulsebitPins },
    },
  };
}
export function nativePulsebitGatt(protocol, options = {}) {
  const peer = nativePulsebit(options),
    g = gattFixture("oxy", protocol, { peer }),
    { openLink, ...rest } = peer.options;
  return {
    ...peer,
    device: g.device,
    requested: g.requested,
    options: { ...rest, device: g.device },
  };
}
export function pulsebitNativeSource(f) {
  const { source, signal, ...native } = f.options;
  return { source, native: { ...native, fileName: pulsebitName } };
}
