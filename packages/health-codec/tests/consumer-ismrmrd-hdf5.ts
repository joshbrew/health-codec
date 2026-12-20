import {
  decodeIsmrmrdHdf5Record,
  ismrmrdHdf5Values,
  ismrmrdHdf5Device,
} from "health-codec/files/ismrmrd-hdf5";
import type {
  IsmrmrdHdf5Recording,
  IsmrmrdHdf5NativeRecord,
} from "health-codec/files/ismrmrd-hdf5";
import { createHealthApi } from "health-codec/api";
declare const recording: IsmrmrdHdf5Recording,
  native: IsmrmrdHdf5NativeRecord,
  body: Uint8Array;
const parsed = decodeIsmrmrdHdf5Record(native, body);
if (parsed.kind === "acquisition") {
  const flags: bigint = parsed.header.flags;
  const raw: Uint8Array = parsed.trajectory;
  void [flags, raw];
}
const image = await recording.readImage("/dataset/image_0", 0);
const attributeBytes: Uint8Array = image.attributes;
const typed = ismrmrdHdf5Values(image);
if (typed.type === "complex128") {
  const elements: Float64Array = typed.values;
  const components: 2 = typed.components;
  void [elements, components];
}
const scan = createHealthApi({
  scan: ismrmrdHdf5Device({
    open: async (input: { record: IsmrmrdHdf5Recording }) => input.record,
  }),
}).device("scan");
await scan.setup({ record: recording });
const result = await scan.getImaging({ kind: "waveform", index: 0 });
if (result.status === "ok" && result.data.imaging.kind === "waveform") {
  const dt: number = result.data.imaging.header.sample_time_us;
  void dt;
}
scan.api.connection()?.readAcquisition(0);
for await (const r of scan.stream("imaging", {
  kind: "image",
  path: "/dataset/image_0",
})) {
  void r;
}
// @ts-expect-error A concrete host recording input remains required.
scan.setup({});
// @ts-expect-error Image index is numeric,not an inferred timestamp.
recording.readImage("/dataset/image_0", "now");
// @ts-expect-error The native waveform does not expose guessed volts.
(await recording.readWaveform(0)).volts;
void attributeBytes;
