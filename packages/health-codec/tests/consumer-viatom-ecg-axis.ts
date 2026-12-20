import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomEcgModel,
  viatomEcgModelDevice,
  type ViatomEcgModelOptions,
} from "../dist/local/viatom/ecg-models.js";
declare const er1: ViatomEcgModelOptions<"LEPU ER1">;
declare const er2: ViatomEcgModelOptions<"CMTouch">;
declare const m5: ViatomEcgModelOptions<"M5">;
const c = createViatomEcgModel(er1),
  axis = await c.getAxis();
const v: Int16Array = axis.data.values,
  rate: number = axis.data.samplingRateRaw,
  order: null = axis.data.axisOrder,
  id: 184 = c.metadata().sdkModelId;
void [v, rate, order, id];
const d = createHealthApi({
  board: viatomEcgModelDevice({ accelerometer: true, profile: true }, er1),
}).device("board");
await d.start({});
const r = await d.getAccelerometer();
if (r.status === "ok") {
  const words: Int16Array = r.data.accelerometer.values,
    raw: Uint8Array = r.data.accelerometer.raw;
  void [words, raw];
}
const modern = createViatomEcgModel(m5);
await modern.getMode();
const model: "M5" = modern.metadata().model,
  id5: 176 = modern.metadata().sdkModelId;
void [model, id5];
// @ts-expect-error ER2 has no established axis API.
createViatomEcgModel(er2).getAxis();
// @ts-expect-error Modern ER3-family models do not expose ER1 axis APIs.
modern.getAxis();
// @ts-expect-error Concrete ER2 model does not admit an accelerometer getter.
viatomEcgModelDevice({ accelerometer: true }, er2);
// @ts-expect-error Flat native words do not invent an XYZ channel map.
axis.data.x;
// @ts-expect-error Source rate is unestablished.
const hz: number = axis.data.sampleRateHz;
// @ts-expect-error A declared constant without a selected registry route is not an admitted model.
createViatomEcgModel({ ...er1, model: "ER1-SP" });
