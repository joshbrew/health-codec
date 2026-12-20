import { createHealthApi } from "../src/api/index.js";
import {
  sysmexCnDevice,
  connectSysmexCn,
  sysmexCnResultViews,
  type SysmexCnOptions,
  type SysmexCnMessage,
} from "../src/clinical/sysmex-cn.js";
import type { AstmPort } from "../src/clinical/astm.js";
declare const port: AstmPort & { readonly custom: () => number };
const options = {
  model: "CN-6500",
  source: {
    targetUserId: "owner",
    connectionId: "cn",
    deviceId: "configured-cn",
    transport: "serial",
  },
  mode: "passive-tap",
  openPort: () => port,
} as const satisfies SysmexCnOptions<typeof port, "CN-6500">;
const c = await connectSysmexCn(options);
const n: number = c.api.port().custom();
const exact: SysmexCnMessage<"CN-6500"> = (await c.read()).message;
const lab = createHealthApi({ lab: sysmexCnDevice(options) }).device("lab");
await lab.start({ signal: new AbortController().signal });
const result = await lab.getEvents();
if (result.status === "ok") {
  const model: "CN-6500" = result.data.events.model;
  for (const view of sysmexCnResultViews(result.data.events)) {
    if (view.kind === "platelet-evaluation" && view.parameter === "~AUC/sec") {
      const unit: "%" = view.reference.unit;
      void unit;
    }
    if (view.kind === "default-assay" && view.code === "A52") {
      const name: "HIT IgGs U/mL" = view.reference.parameter;
      void name;
    }
  }
  void model;
}
type CoagView = Extract<
  import("../src/clinical/sysmex-cn.js").SysmexCnResultView<"CN-3000">,
  { kind: "default-assay" }
>;
// @ts-expect-error CN-3000 has no immuno default-assay reference type.
const immunoCode: CoagView["code"] = "A52";
void immunoCode;
const native: number = lab.api.connection().api.port().custom();
// @ts-expect-error Setup cannot retarget the model selected by the trusted host.
await lab.start({ model: "CN-3000" });
// @ts-expect-error Required model cannot be omitted from the factory.
sysmexCnDevice({
  source: options.source,
  mode: "passive-tap",
  openPort: () => port,
});
void [n, native, exact];
