import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomOxyA5,
  viatomOxyA5Device,
  type ViatomOxyA5Options,
} from "../dist/local/viatom/oxy-models.js";
import { createViatomOxy2Model } from "../dist/local/viatom/oxy2-models.js";
declare const options: ViatomOxyA5Options<"O2NCI">;
const ring = createHealthApi({
  ring: viatomOxyA5Device(
    { ppg: "raw-optical", heartRate: true, profile: true },
    options,
  ),
}).device("ring");
await ring.start({});
const native = ring.api.connection(),
  m = native.metadata();
const model: "O2NCI" = m.model,
  id: 48 = m.sdkModelId,
  radio: "e8fb" = m.radio,
  wire: "oxy2" = m.family,
  product: "common-oxy" = m.productFamily,
  body: "oxy" = m.storedOximetryFamily;
void [model, id, radio, wire, product, body];
const c = await native.getConfig(),
  utc: number = c.utcRaw,
  switchBit: boolean = c.spo2Switch.bit0;
void [utc, switchBit];
// @ts-expect-error This selected config does not assert tenths-of-hours UTC conversion.
c.utcOffsetTenthsRaw;
const params = await native.getParameters(),
  sleep: number | undefined = params.data.sleep?.quietRaw,
  flags: number = params.data.vectorIvState,
  raw: Uint8Array = params.frame.payload;
const command: 2 = params.frame.command;
void [sleep, flags, raw, command];
const p = await ring.getPpg();
if (p.status === "ok") {
  const words: Uint32Array = p.data.ppg.infrared,
    command: 5 = p.data.ppg.command;
  void [words, command];
}
await native.readFile("20260102030405", {
  onChunk: (chunk) => {
    const bytes: Uint8Array = chunk.raw.payload;
    void bytes;
  },
});
// @ts-expect-error No unselected sleep getter is inferred;native optional sleep fields stay documented.
ring.getSleep();
// @ts-expect-error The source common dispatcher has no automatic stream control implementation.
native.setStreaming({ parameters: true });
// @ts-expect-error New OxyII labels use their own nine-model table/profile.
createViatomOxyA5({ ...options, model: "O2MP" });
createViatomOxyA5({
  ...options,
  // @ts-expect-error Vendor auth/key schemes cannot be inferred for this plaintext binding.
  fileAccess: { mode: "t8520-no-reply" },
});
const modern = createViatomOxy2Model({
  ...options,
  profile: "oxy2-models-sdk139",
  model: "O2MP",
});
// @ts-expect-error Internal source-specific query binding does not leak into generic modern public hints.
modern.getParameters();
