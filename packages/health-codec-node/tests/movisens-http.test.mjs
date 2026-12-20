import test from "node:test";
import { verifyMovisens } from "./movisens-proof.mjs";
test(
  "Movisens complete plaintext attributes cross the existing worker/authenticated HTTP boundary",
  { timeout: 15000 },
  async () => {
    await verifyMovisens();
  },
);
