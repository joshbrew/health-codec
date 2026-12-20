import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { proveClariusNative } from "./clarius-proof.mjs";
const [pythonExecutable, libraryPath] = process.argv.slice(2),
  librarySha256 = createHash("sha256")
    .update(readFileSync(libraryPath))
    .digest("hex");
console.log(
  JSON.stringify(
    await proveClariusNative(() => import("health-codec-node/clarius"), {
      pythonExecutable,
      libraryPath,
      librarySha256,
      source: {
        targetUserId: "synthetic",
        connectionId: "installed",
        deviceId: "fixture",
        transport: "native",
      },
      address: "127.0.0.1",
      port: 19001,
      certificate: "synthetic-fixture-only",
      storeDir: dirname(libraryPath),
      maxBufferedReadings: 16,
    }),
  ),
);
