import {
  openMrd,
  mrdBlobSource,
  mrdDevice,
  mrdAcquisitionFlags,
} from "health-codec/clinical/mrd";
import type {
  MrdWaveformUint32,
  MrdImage,
  MrdNumericArray,
  MrdHeader,
} from "health-codec/clinical/mrd";
import { createHealthApi } from "health-codec/api";
declare const file: Blob;
const recording = openMrd(mrdBlobSource(file), { format: "binary" });
for await (const record of recording.messages) {
  if (record.kind === "header") {
    const header: MrdHeader | null = record.data;
    void header;
  }
  if (record.kind === "data" && record.data.kind === "waveformUint32") {
    const wave: MrdWaveformUint32 = record.data.value;
    const timestamp: bigint = wave.timeStampNs;
    const data: Uint32Array = wave.data.data;
    const shape: readonly [bigint, bigint] = wave.data.shape;
    void [timestamp, data, shape];
  }
  if (record.kind === "data" && record.data.kind === "imageComplexDouble") {
    const pixels: Float64Array = record.data.value.data.data;
    const components: 2 = record.data.value.data.components;
    const meta = record.data.value.meta.get("custom");
    if (meta?.[0].kind === "int64") {
      const n: bigint = meta[0].value;
      void n;
    }
    void [pixels, components];
  }
}
const scan = createHealthApi({
  scan: mrdDevice({
    open: async (input: { file: Blob }) =>
      openMrd(mrdBlobSource(input.file), { format: "ndjson" }),
  }),
}).device("scan");
await scan.setup({ file });
scan.api.connection()?.stats();
await scan.getImaging();
declare const image: MrdImage<"float32">;
const pixels: MrdNumericArray<
  "float32",
  readonly [bigint, bigint, bigint, bigint]
> = image.data;
const mask: bigint = mrdAcquisitionFlags.isNoiseMeasurement;
// @ts-expect-error Explicit format is required; no magic fallback.
openMrd(mrdBlobSource(file), {});
// @ts-expect-error Generic data rank stays concrete.
const wrong: readonly [bigint, bigint] = pixels.shape;
// @ts-expect-error No legacy clocks or scanner control are fabricated.
image.head.acquisition_time_stamp;
void [mask, wrong];
