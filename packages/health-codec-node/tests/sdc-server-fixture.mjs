import { sdcDevice } from "health-codec-node/sdc";
/** Only this trusted registration may choose a provider endpoint or interpreter. */
export async function createDevices() {
  const q = new URL(import.meta.url).searchParams;
  return {
    monitor: {
      device: sdcDevice({
        metrics: {
          heartRate: {
            handles: ["numeric.ch0.vmd0"],
            type: "pm:NumericMetricState",
          },
          ecg: {
            handles: ["wave.synthetic"],
            type: "pm:RealTimeSampleArrayMetricState",
          },
        },
      }),
      setup: {
        pythonPath: q.get("python"),
        providerUrl: q.get("provider"),
        allowInsecureDemo: true,
      },
    },
  };
}
