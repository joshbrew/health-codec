import { createHealthApi } from "../dist/api/index.js";
import {
  brainProductsDevice,
  createRdaDecoder,
  connectRda,
  rdaMicrovolts,
  rdaMarkerEvents,
  type RdaPort,
  type RdaData,
  type RdaFormat,
} from "../dist/local/brainproducts.js";
declare const port: RdaPort;
const source = {
  targetUserId: "owner",
  connectionId: "rda",
  deviceId: "recorder",
  transport: "tcp",
};
const board = createHealthApi({
  board: brainProductsDevice({ source, openPort: () => port }),
}).device("board");
await board.start({});
const eeg = await board.getEeg();
if (eeg.status === "ok") {
  const samples: Float32Array = eeg.data.eeg.samples;
  const native: 4 = eeg.data.eeg.nativeType;
  const sensitivity: number =
    eeg.data.eeg.metadata.channels[0].resolutionMicrovolts;
  const raw: Uint8Array = eeg.raw.packet.raw;
  const scaled: readonly Float64Array[] = rdaMicrovolts(eeg.data.eeg);
  // @ts-expect-error RDA carries no absolute acquisition timestamp.
  eeg.data.eeg.timestampUnixNs;
  void [samples, native, sensitivity, raw, scaled];
}
const events = await board.getEvents();
if (events.status === "ok") {
  const code: string | number = events.data.events[0].code.value;
  void code;
}
const connection = board.api.connection(),
  reading = await connection.read();
const clock: "block-relative-no-utc" = reading.clock;
rdaMarkerEvents(reading);
connection.metadata();
connection.stats();
const parser = createRdaDecoder({ textEncoding: "utf-8" });
parser.feed(new Uint8Array(), (p) => {
  if (p.kind === "data") {
    const data: RdaData = p;
    void data;
  }
  return false;
});
// @ts-expect-error Only EEG/marker getters are registered; channel labels cannot establish ECG semantics.
board.getEcg();
// @ts-expect-error Native tools have one canonical location.
board.specific;
// @ts-expect-error Trusted factory registration owns source/address.
board.start({ source });
// @ts-expect-error Explicit source text encodings only.
createRdaDecoder({ textEncoding: "guess" });
await connectRda({ source, openPort: () => port });
void clock;

const integerBoard = createHealthApi({
  board: brainProductsDevice({ format: "int16", source, openPort: () => port }),
}).device("board");
const integerEeg = await integerBoard.getEeg();
if (integerEeg.status === "ok") {
  const samples: Int16Array = integerEeg.data.eeg.samples;
  const native: 2 = integerEeg.data.eeg.nativeType;
  const format: "int16" = integerEeg.data.eeg.format;
  // @ts-expect-error int16 format never silently produces float samples.
  const floats: Float32Array = integerEeg.data.eeg.samples;
  rdaMicrovolts(integerEeg.data.eeg);
  rdaMarkerEvents(integerEeg.raw);
  void [samples, native, format, floats];
}
const integerConnection = await connectRda({
  format: "int16",
  source,
  openPort: () => port,
});
const selected: "int16" = integerConnection.format;
createRdaDecoder({ format: "int16" }).feed(new Uint8Array(), (packet) => {
  if (packet.kind === "data") {
    const samples: Int16Array = packet.samples;
    void samples;
  }
});
declare const dynamic: RdaFormat;
createRdaDecoder({ format: dynamic }).feed(new Uint8Array(), (packet) => {
  if (packet.kind === "data" && packet.format === "int16") {
    const signed: Int16Array = packet.samples;
    const native: 2 = packet.nativeType;
    void [signed, native];
  }
});
// @ts-expect-error No format sniffing or automatic negotiation.
createRdaDecoder({ format: "auto" });
void selected;
// @ts-expect-error A generic argument alone must not select a runtime wire format.
createRdaDecoder<"int16">();
// @ts-expect-error int16 session types require an explicit runtime format selector.
connectRda<"int16">({ source, openPort: () => port });
// @ts-expect-error int16 device types require an explicit runtime format selector.
brainProductsDevice<"int16">({ source, openPort: () => port });
