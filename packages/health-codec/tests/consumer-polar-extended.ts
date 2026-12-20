import { createHealthApi } from "../dist/api/index.js";
import { polarDevice, polarPpiDevice } from "../dist/api/local-sources.js";
import type {
  PolarPpiBlock,
  PolarPpgMetadataBlock,
} from "../dist/local/polar/index.js";
const health = createHealthApi({
  motion: polarDevice({
    gyroscope: { measurement: "gyroscope", sampleRateHz: 52 },
    magnetometer: { measurement: "magnetometer", sampleRateHz: 50 },
    pressure: { measurement: "pressure", sampleRateHz: 1 },
    temperature: { measurement: "skinTemperature", sampleRateHz: 1 },
  }),
  pulse: polarPpiDevice(),
});
async function hints() {
  const c = health.device("motion").api.connection();
  await c.settings("skinTemperature");
  const latest: readonly PolarPpgMetadataBlock[] = c.latestPpgMetadata;
  void latest;
  const r = await health.device("pulse").getHeartRate();
  if (r.status === "ok") {
    const p: PolarPpiBlock = r.data.heartRate;
    const ms: number = p.intervalMs[0],
      t: bigint | null = p.sampleTimesNs[0];
    void ms;
    void t;
    // @ts-expect-error PPI has no fabricated uniform sampling rate.
    p.sampleRateHz;
  }
  // @ts-expect-error Only the temperature generic handle was registered, not PPG.
  health.device("motion").getPpg();
}
const invalid = {
  gyroscope: { measurement: "pressure" as const, sampleRateHz: 1 },
};
// @ts-expect-error Native per-metric configuration must match the registered generic metric.
polarDevice(invalid);
void hints;
