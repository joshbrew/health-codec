import { noraxonDevice } from "health-codec/local/noraxon";
export function createDevices(context) {
  const url = new URL(import.meta.url).searchParams.get("mrUrl");
  return {
    board: {
      device: noraxonDevice(
        {
          emg: [{ index: 0, id: "EMG-1", type: "real.emg" }],
          accelerometer: [{ index: 1, id: "IMU-1", type: "vector3.accel" }],
        },
        {
          url,
          source: context.source("board", "http"),
          channelControl: "enable-all",
          sampleIntervalMs: 0,
        },
      ),
      setup: {},
    },
  };
}
