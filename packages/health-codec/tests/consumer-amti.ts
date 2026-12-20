import {
  openAmtiBsf,
  validateAmtiBsfOptions,
  amtiBsfDevice,
  type AmtiBsfInput,
  type AmtiBsfOptions,
  type AmtiBsfHeader,
} from "../dist/files/amti.js";
import { createHealthApi } from "../dist/api/index.js";
declare const input: AmtiBsfInput;
declare const options: AmtiBsfOptions;
const c = await openAmtiBsf(input, options),
  h: AmtiBsfHeader = c.metadata();
const offsets: readonly number[] = h.instruments[0].offset;
const nativeUnits: number = h.main.units;
const r = await c.read();
if (r) {
  const values: Float64Array = r.values,
    raw: Uint8Array = r.raw,
    shape: readonly [number, number] = r.shape;
  void [values, raw, shape];
}
void [offsets, nativeUnits, validateAmtiBsfOptions(options)];
const plate = createHealthApi({
  plate: amtiBsfDevice(
    { force: [{ column: 4, unit: "lbf" }], profile: true },
    { connect: () => openAmtiBsf(input, options) },
  ),
}).device("plate");
const reading = await plate.getForce();
if (reading.status === "ok") {
  const unit: "lbf" = reading.data.force.channels[0].unit;
  const values: Float64Array = reading.data.force.values;
  void [unit, values];
}
const native = plate.api.connection();
const nativeSource: string = native.source.deviceId;
void nativeSource;
// @ts-expect-error Unselected torque is not a getter.
plate.getTorque();
// @ts-expect-error Native tools use one canonical .api property.
plate.specific;
// @ts-expect-error Explicit observed profile and authorized source are required.
openAmtiBsf(input, {});
// @ts-expect-error Native metadata fields are readonly.
h.main.units = 0;
// @ts-expect-error The file reader does not promise current SDK controls.
c.startAcquisition();
