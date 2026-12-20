import { createHealthApi } from "../dist/api/index.js";
import {
  cobasC311Device,
  cobasC311Results,
  connectCobasC311,
  type CobasC311ResultFields,
} from "../dist/clinical/cobas-c311.js";
import {
  connectAstmMessages,
  type AstmPort,
  type AstmField,
} from "../dist/clinical/astm.js";
declare const port: AstmPort;
const options = {
  mode: "passive-tap" as const,
  source: {
    targetUserId: "owner",
    connectionId: "feed",
    deviceId: "c311",
    transport: "serial",
  },
  openPort: () => port,
};
const lab = createHealthApi({ lab: cobasC311Device(options) }).device("lab");
await lab.start({});
const reading = await lab.getEvents();
if (reading.status === "ok") {
  const profile: "cobas-c311-new-mode-v1.3" = reading.data.events.profile;
  const native: CobasC311ResultFields = cobasC311Results(reading.data.events)[0]
    .native;
  const text: string | undefined = native.value.raw;
  const bytes: Uint8Array = reading.raw.rawMessage.raw;
  for (const r of reading.data.events.records) {
    if (r.kind === "absorbance") {
      const points: AstmField = r.native.deltaAbsorbance;
      void points;
    }
    if (r.kind === "ise-calibration") {
      const potassium: AstmField = r.native.potassium;
      void potassium;
    }
    if (r.kind === "photometric-calibration") {
      const lot: AstmField = r.native.calibratorLot;
      void lot;
    }
  }
  // @ts-expect-error Raw qualitative/blank measurement text is not automatically numeric.
  const number: number = native.value.raw;
  void [profile, text, bytes, number];
}
const connection = await lab.api.connection().read();
const frames: readonly Uint8Array[] = connection.frames.map((f) => f.raw);
void frames;
// @ts-expect-error One report cursor, no invented per-assay glucose getter.
lab.getGlucose();
// @ts-expect-error No native-tools alias.
lab.specific;
// @ts-expect-error Remote setup cannot retarget native port.
lab.start({ openPort: () => port });
// @ts-expect-error Receiver requires explicit frame acceptance policy.
connectCobasC311({ ...options, mode: "receiver" });
const generic = await connectAstmMessages(options);
const nativeMessage: Uint8Array = (await generic.read()).message.raw;
void nativeMessage;
