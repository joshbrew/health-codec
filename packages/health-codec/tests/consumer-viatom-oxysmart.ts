import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomOxySmart,
  viatomOxySmartDevice,
  viatomOxySmartProfiles,
  type ViatomOxySmartOptions,
  type ViatomOxySmartFrame,
} from "../dist/local/viatom/oxysmart.js";
declare const options: ViatomOxySmartOptions;
const d = createHealthApi({
  ox: viatomOxySmartDevice(
    { oxygenSaturation: true, ppg: true, events: true, profile: true },
    options,
  ),
}).device("ox");
await d.start({});
const o = await d.getOxygenSaturation();
if (o.status === "ok") {
  const values: Uint8Array = o.data.oxygenSaturation.values;
  const pulse: number = o.data.oxygenSaturation.parameters.pulseRate;
  if (o.raw.kind === "oxysmart-data") {
    const frame: ViatomOxySmartFrame = o.raw.frame;
    const family: "oxysmart" = frame.family;
    void family;
  }
  void [values, pulse];
}
const p = await d.getProfile();
if (p.status === "ok") {
  const model: "OxySmart" = p.data.profile.model;
  const profile: "oxysmart-sdk139" = p.data.profile.profile;
  void [model, profile];
}
const c = d.api.connection(),
  serial = await c.getSerial(),
  info = await c.getInfo(),
  branch = await c.getBranch();
const family: "oxysmart" = serial.frame.family,
  kind: "serial" = serial.data.kind,
  bytes: Uint8Array = info.data.nameBytes,
  id: 14 = viatomOxySmartProfiles.OxySmart.sdkModelId;
void [family, kind, bytes, id, branch.data.printableAscii];
const w = await d.getPpg();
if (w.status === "ok") {
  const full: Uint8Array = w.data.ppg.sourceSamples,
    high: Uint8Array = w.data.ppg.highBits;
  const cadence: false = w.data.ppg.cadenceVerified;
  void [full, high, cadence];
}
// @ts-expect-error Only the explicitly selected common getters are exposed.
d.getHeartRate();
// @ts-expect-error Native tools have one canonical property.
d.specific;
// @ts-expect-error Complete native serial reply is required.
createViatomOxySmart({ ...options, expectedSerialPayload: undefined });
// @ts-expect-error PC60 is a different selected product policy.
createViatomOxySmart({ ...options, model: "PC-60FW" });
// @ts-expect-error No case/name alias is invented.
createViatomOxySmart({ ...options, model: "Oxysmart" });
// @ts-expect-error Stored files are not established for this branch.
c.readFile("history");
