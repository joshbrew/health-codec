import { tekscanMovieDevice } from "health-codec-node/tekscan";
export function createDevices() {
  return {
    foot: {
      setup: {},
      device: tekscanMovieDevice(
        { activity: true, profile: true, pressure: { unit: "PSI" } },
        {
          path: new URL(import.meta.url).searchParams.get("path"),
          source: {
            targetUserId: "authorized-owner",
            connectionId: "http-test",
            deviceId: "synthetic",
            transport: "file",
          },
          expected: {
            version: "Tekscan Pressure Measurement System synthetic",
            hardware: "synthetic-hardware",
            sensorType: "FSCAN",
          },
        },
      ),
    },
  };
}
