import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomOxy2Model,
  viatomOxy2ModelDevice,
  type ViatomOxy2ModelOptions,
} from "../dist/local/viatom/oxy2-models.js";
declare const options: ViatomOxy2ModelOptions<"O2MP">;
const ring = createHealthApi({
  ring: viatomOxy2ModelDevice(
    { ppg: "raw-optical", heartRate: true, profile: true },
    options,
  ),
}).device("ring");
await ring.start({});
const native = ring.api.connection(),
  m = native.metadata();
const label: "O2MP" = m.model,
  id: 220 = m.sdkModelId,
  family: "oxy2" = m.family,
  radio: "e8fb" = m.radio;
void [label, id, family, radio];
const p = await native.getRawPpg(),
  command: 5 = p.data.command,
  rate: null = p.data.nominalSampleRateHz,
  kind: "samples" = p.data.kind,
  words: Uint32Array = p.data.infrared;
void [command, rate, kind, words];
const common = await ring.getPpg();
if (common.status === "ok") {
  const c: 5 = common.data.ppg.command;
  void c;
}
const fields = await native.getInfo(),
  firmware: readonly [number, number, number, number] = fields.firmware;
void firmware;
await native.getConfig();
await native.listFiles();
const other = createViatomOxy2Model({ ...options, model: "O2Ring SC" }),
  otherId: 226 = other.metadata().sdkModelId;
void otherId;
// @ts-expect-error Classic label is a different native workflow.
createViatomOxy2Model({ ...options, model: "OxyU SE" });
// @ts-expect-error Independently known stable INFO snapshot is required.
createViatomOxy2Model({ ...options, expectedInfoPayload: undefined });
// @ts-expect-error Unselected getter is absent.
ring.getSleep();
createViatomOxy2Model({
  ...options,
  // @ts-expect-error Binary identity is canonical;classic pins are not an alternate input.
  expectedInfo: { SN: "x", SoftwareVer: "x", HardwareVer: "x" },
});
