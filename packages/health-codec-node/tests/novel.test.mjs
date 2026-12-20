import test from "node:test";
import assert from "node:assert/strict";
import { verifyNovel } from "./novel-proof.mjs";
test("Novel recorded sensors retain native data and independent clocks through real worker HTTP", async () => {
  assert.equal((await verifyNovel()).loadsolIndependentClocks, true);
});
