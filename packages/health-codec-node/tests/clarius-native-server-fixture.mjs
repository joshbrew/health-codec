import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { clariusCastNativeDevice } from "../src/clarius.mjs";
export function createDevices() {
  const libraryPath = process.env.HEALTH_CODEC_CLARIUS_FIXTURE_LIBRARY,
    pythonExecutable = process.env.HEALTH_CODEC_CLARIUS_TEST_PYTHON;
  const librarySha256 = createHash("sha256")
    .update(readFileSync(libraryPath))
    .digest("hex");
  return {
    probe: {
      setup: {},
      device: clariusCastNativeDevice({
        pythonExecutable,
        libraryPath,
        librarySha256,
        source: {
          targetUserId: "synthetic-owner",
          connectionId: "http",
          deviceId: "native-fixture",
          transport: "native",
        },
        address: "127.0.0.1",
        port: 19001,
        certificate: "synthetic-fixture-only",
        storeDir: dirname(libraryPath),
        maxBufferedReadings: 16,
      }),
    },
  };
}
