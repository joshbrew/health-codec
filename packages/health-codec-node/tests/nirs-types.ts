import { createHealthApi } from "health-codec/api";
import { nirsDevice } from "health-codec-node/nirs";
const api = createHealthApi({
  head: nirsDevice({
    uid: "native-uid",
    channels: [
      {
        key: "channel:0",
        unit: "uM",
        quantity: "oxyHemoglobin",
        sourceId: "S1",
        detectorId: "D1",
      },
    ],
  }),
});
async function hints() {
  await api
    .device("head")
    .setup({
      libraryPath: "explicit-native-library",
      source: {
        targetUserId: "p",
        connectionId: "c",
        deviceId: "d",
        transport: "lsl",
      },
    });
  const clock = await api.device("head").api.connection().clockCorrection();
  const seconds: number = clock.offsetSeconds;
  void seconds;
  const r = await api.device("head").getNirs();
  if (r.status === "ok") {
    const t: Float64Array = r.raw.timestamps;
    const q: "oxyHemoglobin" = r.data.nirs.channels[0].nirs.quantity;
    void t;
    void q;
  }
  // @ts-expect-error Native inlet source is required and not inferred from UID.
  await api.device("head").setup({ libraryPath: "explicit-native-library" });
}
void hints;
