import test from "node:test";
import assert from "node:assert/strict";
import { verifyPhidgets } from "./phidgets-proof.mjs";
test("Phidgets calibrated/native data survive the acquisition-worker authenticated HTTP path", async () => {
  const p = await verifyPhidgets();
  assert.equal(p.workerHttp, true);
  assert.equal(p.optionalBackends, 0);
});
