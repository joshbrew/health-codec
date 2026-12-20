import test from "node:test";
import assert from "node:assert/strict";
import { brainAccessDevice } from "../src/brainaccess.mjs";
import { config } from "./fixtures/brainaccess-source.mjs";
import { verifyBrainAccess } from "./brainaccess-proof.mjs";
test(
  "BrainAccess native rows/contact, explicit mode and motion pass actual acquisition worker/authenticated HTTP without backends",
  { timeout: 10000 },
  verifyBrainAccess,
);
test("native registration is inert and rejects implicit receiver DSP", () => {
  const options = {
      libraryPath: "C:/explicit-missing-liblsl.dll",
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "d",
        transport: "lsl",
      },
    },
    d = brainAccessDevice(config(), options);
  assert.equal(typeof d.getEeg, "function");
  assert.equal(typeof d.api.connection, "function");
  assert.throws(() =>
    brainAccessDevice(config(), { ...options, processing: {} }),
  );
});
