import test from "node:test";
import assert from "node:assert/strict";
import { verifyMetaWear } from "./metawear-proof.mjs";
test("MetaWear common sensors retain typed values through the existing acquisition worker and authorized HTTP", async () => {
  const proof = await verifyMetaWear();
  assert.equal(proof.workerHttp, true);
  assert.equal(proof.optionalBackends, 0);
});
