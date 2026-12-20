import { createHealthApi } from "health-codec/api";
import {
  brainFlowProfileDevice,
  brainFlowProfiles,
} from "health-codec-node/profiles";
declare const source: {
  targetUserId: string;
  connectionId: string;
  deviceId: string;
  transport: "bluetooth";
};
const emg = createHealthApi({
  arm: brainFlowProfileDevice("oymotion-gforce-pro"),
}).device("arm");
emg.setup({ source, libraryPath: "sdk", allowDiscovery: true });
emg.setup({
  source,
  libraryPath: "sdk",
  allowDiscovery: true,
  // @ts-expect-error The vendor wrapper cannot target a MAC address.
  params: { mac_address: "ignored" },
});
// @ts-expect-error Live first-device discovery must be explicitly enabled.
emg.setup({ source, libraryPath: "sdk" });
const trio = createHealthApi({
  head: brainFlowProfileDevice("synchroni-trio", { metrics: ["eeg", "ecg"] }),
}).device("head");
trio.setup({
  source,
  libraryPath: "sdk",
  params: { mac_address: "host-selected" },
});
// @ts-expect-error Native Synchroni identifiers are mandatory for live setup.
trio.setup({ source, libraryPath: "sdk" });
// @ts-expect-error Sync-Uno has no native ECG getter binding.
brainFlowProfileDevice("synchroni-uno", { metrics: ["ecg"] });
// @ts-expect-error No inferred gyro/motion stream for the OYMotion wrapper.
brainFlowProfileDevice("oymotion-gforce-dual", { metrics: ["gyroscope"] });
const field: "ecg_channels" =
  brainFlowProfiles["synchroni-ob3000"].metrics.ecg.field;
const r = await trio.getEcg();
if (r.status === "ok") {
  const values: Float64Array = r.data.ecg.channels[0].values;
  void values;
}
const enophone = createHealthApi({
  head: brainFlowProfileDevice("enophone"),
}).device("head");
// @ts-expect-error Paired Bluetooth Classic requires its OS Bluetooth identifier.
enophone.setup({ source, libraryPath: "sdk" });
enophone.setup({
  source,
  libraryPath: "sdk",
  params: { mac_address: "paired-address" },
});
emg.setup({
  source,
  libraryPath: "sdk",
  playback: true,
  params: { file: "synthetic.tsv" },
});
const native = trio.api.connection();
native.read(0);
void field;
