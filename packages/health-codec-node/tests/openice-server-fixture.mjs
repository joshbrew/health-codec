import { openIceDevice } from "health-codec-node/openice";
/** Trusted registration;remote requests cannot select Python,XML,domain,device or patient context. */
export async function createDevices() {
  const pythonPath = new URL(import.meta.url).searchParams.get("python");
  if (!pythonPath) throw Error("Missing trusted test runtime");
  return {
    monitor: {
      device: openIceDevice({
        readers: {
          heartRate: {
            topic: "Numeric",
            metricIds: ["MDC_ECG_HEART_RATE"],
            instanceIds: [7],
          },
          ecg: { topic: "SampleArray", metricIds: ["MDC_ECG_LEAD_II"] },
        },
      }),
      setup: {
        pythonPath,
        domainId: 214,
        partitions: ["codec-synthetic"],
        uniqueDeviceIdentifier: "synthetic-udi",
        wireProfile: "published-xml",
      },
    },
  };
}
