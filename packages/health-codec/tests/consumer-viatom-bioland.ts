import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomBioland,
  viatomBiolandDevice,
  type ViatomBiolandOptions,
  type ViatomBiolandClock,
  type ViatomBiolandFrame,
} from "../dist/local/viatom/bioland.js";
declare const options: ViatomBiolandOptions;
declare const clock: ViatomBiolandClock;
const d = createHealthApi({
  meter: viatomBiolandDevice({ glucose: true, profile: true }, options),
}).device("meter");
await d.start({});
const r = await d.getGlucose();
if (r.status === "ok") {
  const x = r.data.glucose;
  if (x.kind === "glucose") {
    const mg: number = x.valueMgDl,
      mmol: number = x.sdkValueMmolL,
      date: "device-civil-minute" = x.clockBasis,
      reserved: number = x.reservedRaw;
    void [mg, mmol, date, reserved];
  } else {
    const empty: "no-data" = x.kind;
    const raw: Uint8Array = x.raw;
    void [empty, raw];
  }
  if (r.raw.kind === "bioland-bgm-data") {
    const frame: ViatomBiolandFrame = r.raw.frame;
    const family: "bioland-bgm" = frame.family;
    void family;
  }
}
const native = d.api.connection(),
  result = await native.getGlucose(clock),
  info = await native.getInfo(clock);
const window: "host-request-window" = result.correlation,
  packet: Uint8Array = result.request,
  serial: string | null = info.data.serial,
  sdk: 82 = native.metadata().sdkModelId;
void [window, packet, serial, sdk];
// @ts-expect-error Native requests require an explicit clock;no host time generated.
native.getInfo();
// @ts-expect-error Same explicit clock requirement for native glucose.
native.getGlucose();
// @ts-expect-error No second native alias.
d.specific;
// @ts-expect-error Unselected events getter is not present.
d.getEvents();
// @ts-expect-error Unsupported metrics cannot be selected.
viatomBiolandDevice({ heartRate: true }, options);
// @ts-expect-error No attested request counter or measured seconds.
result.reading.data.second;
// @ts-expect-error Clock/history/settings APIs not invented.
native.readHistory();
// @ts-expect-error README1003 is a conflicting unaccepted transport route.
createViatomBioland({ ...options, profile: "bioland-bgm-readme" });
