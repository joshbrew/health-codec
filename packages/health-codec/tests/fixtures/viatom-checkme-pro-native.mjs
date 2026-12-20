import { nativeCheckme } from "./viatom-checkme-le-native.mjs";
import { gattFixture } from "./viatom.mjs";
import { proKinds, proLog, proSelection } from "./viatom-checkme-pro.mjs";
export const proPins = {
  SN: "SYNTHETIC-PRO", Model: "CheckmePro-fixture", SoftwareVer: "1.3.9-fixture",
  FileVer: "1", SPCPVer: "1", BranchCode: "synthetic-pro-branch",
};
const names = { users:"usr.dat",ecg:"ecg.dat",oximetry:"oxi.dat",temperature:"tmp.dat",sleep:"slm.dat","blood-pressure":"nibp.dat","daily-check":"dlc.dat",pedometer:"ped.dat",glucose:"glu.dat" };
export const proName = (kind, id = 7) => `${proSelection(kind,id).deviceUserId ?? ""}${names[kind]}`;
export function nativePro({ files, info, ...input } = {}) {
  const defaults = Object.fromEntries(proKinds.flatMap(kind => [0,7,255].map(id => [proName(kind,id),proLog(kind)])));
  const peer = nativeCheckme({ ...input, files: files ?? { ...defaults, "selected-opaque": Uint8Array.of(0,255,165,90,85) }, info: { ...proPins, ...info } });
  return { ...peer, options: { ...peer.options, profile:"checkme-pro-classic-v1",expectedInfo:{...proPins} } };
}
export function nativeProGatt(protocol, input) {
  const peer = nativePro(input), g = gattFixture("oxy",protocol,{peer});
  const {openLink,...o}=peer.options;
  return { ...peer, device:g.device, requested:g.requested, options:{...o,device:g.device} };
}
