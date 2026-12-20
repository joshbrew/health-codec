import test from "node:test";
import assert from "node:assert/strict";
import { verifySensel } from "./sensel-proof.mjs";
test("Sensel native counts,contacts and clocks survive actual acquisition-worker HTTP", async () => {
  assert.equal((await verifySensel()).forceLabelsAndContacts, true);
});
