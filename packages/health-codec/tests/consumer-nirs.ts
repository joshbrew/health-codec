import { createHealthApi } from "../dist/api/index.js";
import {
  nirsDevice,
  nirxDevice,
  artinisDevice,
  nirsGatewayDevice,
} from "../dist/local/nirs.js";
import type { NirsLslConnection, NirsConfig } from "../dist/local/nirs.js";
const config = {
  uid: "observed-uid",
  channels: [
    {
      key: "channel:0",
      quantity: "intensity",
      unit: "counts",
      wavelengthNm: 760,
      sourceId: "S1",
      detectorId: "D1",
    },
  ],
  probe: {
    lengthUnit: "mm",
    sources: [{ id: "S1", position: [0, 0, 0] }],
    detectors: [{ id: "D1", position: [30, 0, 0] }],
  },
} as const;
declare const connection: NirsLslConnection & {
  clockCorrection(): Promise<{ offsetSeconds: number }>;
};
const health = createHealthApi({
  cortex: nirsDevice(config, {
    connect: (_input: { approvedSource: string }) => connection,
  }),
  nirx: nirxDevice(config, { connect: () => connection }),
  artinis: artinisDevice(config, { connect: () => connection }),
  browser: nirsGatewayDevice(config),
});
async function hints() {
  const r = await health.device("cortex").getNirs();
  if (r.status === "ok") {
    const wavelength: 760 | undefined =
      r.data.nirs.channels[0].nirs.wavelengthNm;
    const time: Float64Array = r.raw.timestamps;
    const originalKey: string = r.data.nirs.channels[0].key;
    void wavelength;
    void time;
    void originalKey;
    // @ts-expect-error No silently derived hemoglobin field.
    const hbo: number = r.data.nirs.channels[0].hemoglobin;
    void hbo;
  }
  const correction = await health
    .device("cortex")
    .api.connection()
    .clockCorrection();
  const seconds: number = correction.offsetSeconds;
  void seconds;
  const invalid: NirsConfig = {
    uid: "x",
    // @ts-expect-error Literal NIRS quantities have specific semantics.
    channels: [{ key: "x", unit: "counts", quantity: "eeg" }],
  };
  void invalid;
}
void hints;
