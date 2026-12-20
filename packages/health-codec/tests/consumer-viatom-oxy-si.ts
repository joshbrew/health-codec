import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomSi,
  viatomSiDevice,
  createViatomSiDecoder,
  type ViatomSiOptions,
} from "../dist/local/viatom/oxy-si.js";
declare const options: ViatomSiOptions<"Si PO2">;
const d = createHealthApi({
  si: viatomSiDevice(
    { ppg: "raw-optical", accelerometer: true, sleep: true, profile: true },
    options,
  ),
}).device("si");
await d.start({});
const c = d.api.connection(),
  m = c.metadata();
const model: "Si PO2" = m.model,
  id: 130 = m.sdkModelId,
  family: "oxy-si" = m.family;
void [model, id, family];
const i = await c.getInfo(),
  channel: "classic" | "automatic" = i.frame.transportChannel,
  association: "sole-classic-info-request" | "native-command" =
    i.frame.commandAssociation;
void [channel, association];
const p = await d.getPpg();
if (p.status === "ok") {
  const ir: Uint32Array = p.data.ppg.infrared;
  void ir;
}
const a = await d.getAccelerometer();
if (a.status === "ok") {
  const x: Int16Array = a.data.accelerometer.x;
  void x;
}
const alternate = createViatomSi({ ...options, model: "Si PO4" });
const id4: 174 = alternate.metadata().sdkModelId;
void id4;
const decoder = createViatomSiDecoder();
decoder.push(new Uint8Array(), "classic");
// @ts-expect-error Source channel is required by the native dual-stream decoder.
decoder.push(new Uint8Array());
// @ts-expect-error S2 is not a Si model/transport alias.
createViatomSi({ ...options, model: "BBSM S2" });
// @ts-expect-error Unselected getter absent.
d.getHeartRate();
// @ts-expect-error No demand raw PPG on this automatic session.
c.getRawPpg();
