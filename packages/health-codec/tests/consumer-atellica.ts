import { createHealthApi } from "../dist/api/index.js";
import {
  atellicaDevice,
  atellicaResults,
  parseAtellicaMessage,
  type AtellicaResultFields,
} from "../dist/clinical/atellica.js";
import {
  connectAstmStream,
  astmTextBytes,
  createAstmWireDecoder,
  type AstmPort,
  type AstmField,
} from "../dist/clinical/astm.js";
declare const port: AstmPort;
const source = {
  targetUserId: "lab-operator",
  connectionId: "lis",
  deviceId: "configured-analyzer",
  transport: "tcp",
};
const lab = createHealthApi({
  lab: atellicaDevice({
    source,
    mode: "receiver",
    openPort: () => port,
    acceptFrame: async (frame, context) => {
      const raw: Uint8Array = frame.raw;
      const signal: AbortSignal = context.signal;
      void [raw, signal];
      return true;
    },
  }),
}).device("lab");
await lab.start({});
const report = await lab.getEvents();
if (report.status === "ok") {
  const first = atellicaResults(report.data.events)[0];
  const native: AtellicaResultFields = first.native;
  const raw: string | undefined = native.value.raw;
  const parts: readonly (readonly string[])[] = native.status.repetitions;
  const bytes: Uint8Array = report.raw.rawMessage.raw;
  const received: number = report.raw.receivedTimeMs;
  for (const record of report.data.events.records) {
    if (record.kind === "manufacturer-calibration") {
      const lot: AstmField = record.native.reagentLot;
      void lot;
    }
    if (record.kind === "result") {
      const date: AstmField = record.native.completedAt;
      // @ts-expect-error Result values stay exact comparator/qualitative text, not automatic numbers.
      const value: number = record.native.value.raw;
      void [date, value];
    }
  }
  void [raw, parts, bytes, received];
}
const result = await lab.api.connection().read();
const wire: Uint8Array = result.frames[0].raw;
void wire;
// @ts-expect-error No hidden native-tools alias.
lab.specific;
// @ts-expect-error This feed has one events cursor, no automatic per-patient/assay glucose mapping.
lab.getGlucose();
// @ts-expect-error Receiver mode requires an explicit frame acceptance policy.
connectAstmStream({ mode: "receiver", source, openPort: () => port });
// @ts-expect-error Passive mode cannot send acknowledgments through a receiver acceptance policy.
connectAstmStream({
  mode: "passive-tap",
  source,
  openPort: () => port,
  acceptFrame: () => true,
});
// @ts-expect-error Device setup cannot choose a new native endpoint.
lab.start({ openPort: () => port });
const message = parseAtellicaMessage(astmTextBytes("H|\\^&\rL|1|N\r"));
const original: Uint8Array = message.original.raw;
void original;
const parser = createAstmWireDecoder();
parser.feed(new Uint8Array(), (event) => {
  if (event.kind === "frame") {
    const kind: "intermediate" | "final" = event.ending;
    void kind;
  }
});
