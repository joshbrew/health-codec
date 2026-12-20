import {
  openIceDevice,
  connectOpenIce,
  openIceRequirements,
} from "health-codec-node/openice";
import { createHealthApi } from "health-codec/api";
const definition = openIceDevice({
  readers: {
    ecg: { topic: "SampleArray", metricIds: ["MDC_ECG_LEAD_II"] },
    heartRate: { topic: "Numeric" },
  },
});
const monitor = createHealthApi({ monitor: definition }).device("monitor");
await monitor.setup({
  domainId: 15,
  partitions: ["selected-partition"],
  uniqueDeviceIdentifier: "selected-device",
  pythonPath: "/host/python",
});
const reading = await monitor.getEcg({ waitMs: 1000 });
if (reading.status === "ok")
  for (const row of reading.data.ecg.samples)
    if (row.data) {
      const values: Float32Array = row.data.values;
      void values;
    }
const backendVersion: "1.2.4" | undefined =
  monitor.api.connection()?.backend.version;
const native = await connectOpenIce({
  domainId: 15,
  partitions: [""],
  uniqueDeviceIdentifier: "device",
  pythonPath: "/host/python",
  readers: { waveform: { topic: "SampleArray" } },
});
const rows = await native.take("waveform", { waitMs: 1000 });
const all = await native.takeAll({ waitMs: 1000 });
for (const row of all.waveform.samples)
  if (row.data) {
    const channels: Float32Array = row.data.values;
    void channels;
  }
for (const r of rows.samples)
  if (r.data) {
    const vector: Float32Array = r.data.values;
    void vector;
  }
// @ts-expect-error No unconfigured DDS reader.
native.take("other");
// @ts-expect-error Backend is explicitly selected;never searched.
connectOpenIce({
  domainId: 15,
  partitions: [""],
  uniqueDeviceIdentifier: "device",
  readers: { waveform: { topic: "SampleArray" } },
});
void [backendVersion, openIceRequirements];
