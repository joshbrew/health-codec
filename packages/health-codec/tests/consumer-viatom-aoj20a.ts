import {
  createViatomAoj20a,
  viatomAoj20aDevice,
  type ViatomAoj20aOptions,
} from "../dist/local/viatom/aoj20a.js";
import { createHealthApi } from "../dist/api/index.js";
declare const options: ViatomAoj20aOptions;
const native = createViatomAoj20a(options);
await native.ready;
const model: 18 = native.metadata().sdkModelId;
const result = await native.requestTemperature();
if (result.data.kind === "temperature") {
  const value: number = result.data.valueCelsius,
    unit: "degC" = result.data.unit;
  void [value, unit];
} else {
  const code: number = result.data.codeRaw;
  void code;
}
const history = await native.readHistory({
  onRecord: (record) => {
    const civil: "device-civil-minute" = record.clockBasis;
    const value: number = record.valueCelsius;
    void [civil, value];
  },
});
const bytes: Uint8Array = history.end.raw;
const board = createHealthApi({
  t: viatomAoj20aDevice({ temperature: true, profile: true }, options),
}).device("t");
await board.start({});
const r = await board.getTemperature();
if (r.status === "ok" && r.data.temperature.kind === "temperature") {
  const temp: number = r.data.temperature.valueCelsius;
  void temp;
}
await board.api.connection().readHistory();
void [model, bytes];
// @ts-expect-error AOJ-20A has no verified native serial field.
native.metadata().info.serial;
// @ts-expect-error Minute-resolution native history has no invented seconds/UTC.
history.records[0].second;
// @ts-expect-error Readonly interface never exposes history deletion.
native.deleteData();
// @ts-expect-error No undocumented heart-rate getter.
viatomAoj20aDevice({ heartRate: true }, options);
// @ts-expect-error Unselected events getter is not present.
board.getEvents();
