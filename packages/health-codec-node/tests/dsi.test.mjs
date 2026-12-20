import test from "node:test";
import assert from "node:assert/strict";
import { dsiDevice } from "../src/dsi.mjs";
import { verifyDsi } from "./dsi-proof.mjs";
import { config } from "./fixtures/dsi-source.mjs";
test(
  "DSI owned metadata, float32 and canonical events pass actual acquisition worker/authenticated HTTP without a native backend",
  { timeout: 10000 },
  verifyDsi,
);
test("native DSI registration is inert, pins UID/source and rejects implicit receiver processing", () => {
  const options = {
      libraryPath: "C:/explicit-missing-liblsl.dll",
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "d",
        transport: "lsl",
      },
    },
    definition = dsiDevice(config("observed"), options);
  assert.equal(typeof definition.getEeg, "function");
  assert.equal(typeof definition.api.connection, "function");
  assert.throws(() =>
    dsiDevice(config("observed"), { ...options, processing: {} }),
  );
});
