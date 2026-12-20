import {
  openIceDevice,
  decodeOpenIceBatch,
  openIceTimeNs,
} from "health-codec/clinical/openice";
import type {
  OpenIceConnection,
  OpenIceSample,
  OpenIceTopicTypes,
} from "health-codec/clinical/openice";
import type { RemoteHealthApi } from "health-codec/api/remote";
import { createHealthApi } from "health-codec/api";
const readers = {
  heartRate: { topic: "Numeric", metricIds: ["MDC_ECG_HEART_RATE"] },
  ecg: { topic: "SampleArray", metricIds: ["MDC_ECG_LEAD_II"] },
  devices: { topic: "DeviceIdentity" },
} as const;
declare const source: OpenIceConnection<typeof readers>;
const definition = openIceDevice({
  readers,
  connect: async (_input: { uniqueDeviceIdentifier: string }) => source,
});
const monitor = createHealthApi({ monitor: definition }).device("monitor");
await monitor.setup({ uniqueDeviceIdentifier: "host-selected" });
const ecg = await monitor.getEcg({ waitMs: 1000 });
if (ecg.status === "ok")
  for (const sample of ecg.data.ecg.samples)
    if (sample.info.valid_data && sample.data) {
      const waveform: Float32Array = sample.data.values;
      const clock: bigint = sample.info.source_timestamp;
      const native: OpenIceTopicTypes["SampleArray"] = sample.data;
      void [waveform, clock, native];
    }
declare const remote: RemoteHealthApi<{ monitor: typeof definition }>;
const hr = await remote.devices.monitor.getHeartRate({ waitMs: 1000 });
if (hr.status === "ok")
  for (const sample of hr.data.heartRate.samples)
    if (sample.data) {
      const value: number = sample.data.value;
      openIceTimeNs(sample.data.device_time);
      void value;
    }
declare const row: OpenIceSample;
if (row.topic === "DeviceIdentity" && row.data) {
  const bytes: Uint8Array = row.data.icon.image;
  void bytes;
}
declare const disposed: OpenIceSample<"Numeric">;
if (disposed.keys) {
  const nativeUnit: string = disposed.keys.unit_id;
  // @ts-expect-error Disposed keys cannot expose a stale measurement value.
  disposed.keys.value;
  void nativeUnit;
}
const connection = monitor.api.connection();
await connection?.matchedPublications("ecg");
// @ts-expect-error Only declared reader keys are available.
connection?.take("unconfigured");
// @ts-expect-error Native tools have one canonical API property.
monitor.specific;
// @ts-expect-error Setup preserves the host input requirements.
monitor.setup({});
void decodeOpenIceBatch;
