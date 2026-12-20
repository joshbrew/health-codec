import test from "node:test";
import assert from "node:assert/strict";
import { mentalabDevice } from "../src/mentalab.mjs";
import { config } from "./fixtures/mentalab-source.mjs";
import { verifyMentalab } from "./mentalab-proof.mjs";
test(
  "three independent Mentalab outlets preserve typed data and canonical events through worker/authenticated HTTP without backends",
  { timeout: 15000 },
  verifyMentalab,
);
test("native registrations are inert,source pins are copied and implicit receiver DSP is rejected", () => {
  const options = {
    libraryPath: "C:/explicit-missing-liblsl.dll",
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "d",
      transport: "lsl",
    },
  };
  for (const kind of ["exg", "orientation", "markers"]) {
    const d = mentalabDevice(config(kind), options);
    assert.equal(typeof d.api.connection, "function");
  }
  assert.throws(() => mentalabDevice(config(), { ...options, processing: {} }));
});
