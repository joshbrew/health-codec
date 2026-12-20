import { createHealthApi } from "health-codec/api";
import {
  tmsiApexSourceDevice,
  validateTmsiApexRecordingDescriptor,
  type TmsiApexConnection,
  snapshotTmsiApexChunk,
  type TmsiApexChunk,
  type TmsiApexMetadata,
} from "health-codec/local/tmsi/apex";
declare const c: TmsiApexConnection, raw: TmsiApexChunk, m: TmsiApexMetadata;
async function hints() {
  const b = createHealthApi({
    b: tmsiApexSourceDevice(
      { eeg: [8] },
      { source: c.source, connect: () => c },
    ),
  }).device("b");
  const r = await b.getEeg();
  if (r.status === "ok") {
    const data: Float32Array = r.data.eeg.channels[0].values;
    const id: number = r.data.eeg.channels[0].descriptor.ChanIdx;
    void [data, id];
  }
  // @ts-expect-error Only selected generic getters exist.
  await b.getEmg();
  const reading = snapshotTmsiApexChunk(raw, m);
  if (reading.mode === "impedance") {
    const ids: Uint16Array = reading.records.channelIndices;
    const signs: Int16Array = reading.records.imaginary;
    void [ids, signs];
  } else {
    const words: Uint32Array = reading.words[0];
    void words;
  }
  // @ts-expect-error No setup identity overrides.
  await b.start({ deviceId: 4 });
}
void hints;
const file = validateTmsiApexRecordingDescriptor({});
const savedYear: number = file.details.StartTime.Year;
const annotations: Uint8Array = file.details.UserString1;
const real: number = file.impedanceReports[0].ImpedanceRe;
// @ts-expect-error File header has concrete native fields,not arbitrary source keys.
file.header.timezone;
void [savedYear, annotations, real];
