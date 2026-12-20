import test from "node:test";
import assert from "node:assert/strict";
import { tmsiDevice } from "../src/tmsi.mjs";
import { config } from "./fixtures/tmsi-source.mjs";
import { verifyTmsi } from "./tmsi-proof.mjs";
test(
  "TMSi raw channels/metadata, typed EEG/EMG and clock evidence pass actual acquisition worker/authenticated HTTP",
  { timeout: 10000 },
  verifyTmsi,
);
test("native TMSi registration stays inert and rejects receiver DSP", () => {
  const options = {
      libraryPath: "C:/explicit-missing-liblsl.dll",
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "d",
        transport: "lsl",
      },
    },
    d = tmsiDevice(config(), options);
  assert.equal(typeof d.getEmg, "function");
  assert.equal(typeof d.api.connection, "function");
  assert.throws(() => tmsiDevice(config(), { ...options, processing: {} }));
});
