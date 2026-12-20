import { bertecDevice } from "health-codec-node/bertec";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
export function createDevices() {
  const pythonExecutable = new URL(import.meta.url).searchParams.get(
    "pythonExecutable",
  );
  return {
    plates: {
      device: bertecDevice(
        {
          force: [{ serial: "FIX-A", channel: 2, unit: "N", axis: "z" }],
          torque: [{ serial: "FIX-B", channel: 3, unit: "N*m", axis: "x" }],
          events: true,
          profile: true,
        },
        {
          profile: "bertec-2.57-le-pack8",
          source: {
            targetUserId: "fixture-owner",
            connectionId: "server-force",
            deviceId: "selected-plates",
            transport: "native",
          },
          serialNumbers: ["FIX-A", "FIX-B"],
          pythonExecutable,
          libraryPath: resolve(
            new URL(import.meta.url).searchParams.get("controls") === "1"
              ? "controls.dll"
              : "normal.dll",
          ),
          bridgePath: fileURLToPath(
            new URL("./bertec_fixture.py", import.meta.url),
          ),
          timeoutMs: 5000,
          discoveryTimeoutMs: 2000,
          closeTimeoutMs: 1000,
          ...(new URL(import.meta.url).searchParams.get("controls") === "1"
            ? {
                streamControl: { syncPinMode: 32, auxPinMode: 33 },
                averaging: 5,
                lowpassFiltering: 8,
              }
            : {}),
        },
      ),
      setup: {},
    },
  };
}
