import {
  openIsmrmrd,
  ismrmrdBlobSource,
  ismrmrdValues,
  ismrmrdDevice,
} from "health-codec/clinical/ismrmrd";
import type {
  IsmrmrdByteSource,
  IsmrmrdImageHeader,
  IsmrmrdAcquisitionHeader,
} from "health-codec/clinical/ismrmrd";
import { createHealthApi } from "health-codec/api";
declare const source: IsmrmrdByteSource;
const recording = openIsmrmrd(source),
  item = await recording.messages.next();
if (!item.done) {
  const m = item.value;
  if (m.kind === "acquisition") {
    const h: IsmrmrdAcquisitionHeader = m.header;
    const exact: bigint = h.channel_mask[0];
    const bytes: Uint8Array = m.trajectory;
    void [exact, bytes];
  }
  if (m.kind === "image") {
    const h: IsmrmrdImageHeader = m.header;
    const len: bigint = m.attributeLength;
    void [h, len];
  }
  if (m.kind === "waveform") {
    const clock: number = m.header.time_stamp;
    void clock;
  }
  if (m.kind === "ndarray") {
    const shape: readonly bigint[] = m.dimensions;
    void shape;
  }
}
const scan = createHealthApi({
  scan: ismrmrdDevice({
    open: async (input: { file: Blob }, signal) =>
      openIsmrmrd(ismrmrdBlobSource(input.file), { signal }),
  }),
}).device("scan");
declare const file: Blob;
await scan.setup({ file });
const read = await scan.getImaging();
if (read.status === "ok" && read.data.imaging.kind === "acquisition") {
  const v = ismrmrdValues(read.data.imaging);
  if (v.type === "complex64") {
    const raw: Float32Array = v.values;
    const components: 2 = v.components;
    void [raw, components];
  }
}
scan.api.connection()?.stats();
// @ts-expect-error Concrete source input remains required.
scan.setup({});
if (!item.done && item.value.kind === "waveform") {
  // @ts-expect-error The waveform payload has no inferred volts field.
  item.value.header.volts;
}
// @ts-expect-error Host-native NDArray width is explicit4/8,never guessed16.
openIsmrmrd(source, { sizeTBytes: 16 });
