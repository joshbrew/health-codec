import {
  arrusDevice,
  ultrasoundConnection,
  ultrasoundSamples,
  type UltrasoundFrame,
  type ArrusTx,
} from "../dist/clinical/arrus.js";
import { createHealthApi } from "../dist/api/index.js";
const connection = ultrasoundConnection({
  label: "cpu",
  async read() {
    return null;
  },
  async close() {},
});
const label: string = connection.api.source.label;
const api = createHealthApi({
  us: arrusDevice({ connect: async (_setup: { id: string }) => connection }),
});
const us = await api.start("us", { id: "synthetic" }),
  result = await us.getImaging();
if (result.status === "ok") {
  const frame: UltrasoundFrame | null = result.data.imaging;
  if (frame) {
    const samples: Int16Array | Uint16Array | Float32Array | Float64Array =
      ultrasoundSamples(frame);
    const op = frame.header.native.context.raw_sequence.ops[0],
      tx = op.tx;
    if ("$set" in tx) {
      const first: ArrusTx = tx.$set[0];
      void first;
    } else {
      const pulse = tx.excitation;
      if ("center_frequency" in pulse) {
        const rate = pulse.center_frequency;
        void rate;
      }
    }
    // @ts-expect-error Bytes are not a reconstructed grayscale image.
    const pixels: Uint8ClampedArray = samples;
  }
}
// @ts-expect-error Only .api is canonical.
us.specific;
const nativeLabel: string | undefined = us.api.connection()?.api.source.label;
void [label, nativeLabel];
