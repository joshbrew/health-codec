import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPfPod,
  viatomPfPodDevice,
  viatomPfPodProfiles,
  type ViatomPfPodOptions,
  type ViatomPfPodFrame,
  type ViatomPfPodModel,
} from "../dist/local/viatom/pf-pod.js";
declare const options: ViatomPfPodOptions;
const d = createHealthApi({
  finger: viatomPfPodDevice(
    { oxygenSaturation: true, ppg: true, profile: true },
    options,
  ),
}).device("finger");
await d.start({});
const r = await d.getOxygenSaturation();
if (r.status === "ok") {
  const value: Uint8Array = r.data.oxygenSaturation.values;
  const pulse: number = r.data.oxygenSaturation.parameters.pulseRate;
  if (r.raw.kind === "pf-pod-data") {
    const frame: ViatomPfPodFrame = r.raw.frame;
    const family: "pf-pod" = frame.family;
    void family;
  }
  void [value, pulse];
}
const p = await d.getProfile();
if (p.status === "ok") {
  const profile: "pf-pod-sdk139" = p.data.profile.profile;
  const model: ViatomPfPodModel = p.data.profile.model;
  void [profile, model];
}
const c = d.api.connection(),
  info = await c.getInfo(),
  serial = await c.getSerial();
const format: "f0" | "0f" = info.data.format;
const family: "pf-pod" = serial.frame.family;
const id: 86 = viatomPfPodProfiles["PF-10AW1"].sdkModelId;
const w = await d.getPpg();
if (w.status === "ok") {
  const source: Uint8Array = w.data.ppg.sourceSamples;
  const highBits: Uint8Array = w.data.ppg.highBits;
  void [source, highBits];
}
void [format, family, id];
// @ts-expect-error Different PF branch;hyphen is significant.
createViatomPfPod({ ...options, model: "PF-10AW-1" });
// @ts-expect-error Modern BWS edition is not classic BW.
createViatomPfPod({ ...options, model: "PF-10BWS" });
// @ts-expect-error SDK advertising names are not setup aliases.
createViatomPfPod({ ...options, model: "POD-1_SN" });
// @ts-expect-error Native serial pin is required for every selected classic policy.
createViatomPfPod({ ...options, expectedSerialPayload: undefined });
// @ts-expect-error Only the selected common getters appear.
d.getHeartRate();
// @ts-expect-error Native tools have one canonical property.
d.specific;
// @ts-expect-error Native history not established for this selected branch.
c.readFile("history");
