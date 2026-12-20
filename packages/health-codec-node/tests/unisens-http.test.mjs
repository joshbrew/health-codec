import test from "node:test";
import { verifyUnisens } from "./unisens-proof.mjs";
import { makeUnisensFixture } from "./fixtures/unisens-fixture.mjs";
test(
  "Unisens actual directory crosses the worker/authenticated HTTP boundary",
  { timeout: 15000 },
  async () => {
    const f = await makeUnisensFixture();
    try {
      await verifyUnisens(f.path);
    } finally {
      await f.close();
    }
  },
);
