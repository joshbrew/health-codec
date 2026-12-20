import test from "node:test";
import { verifyVernier } from "./vernier-proof.mjs";
test(
  "Vernier native packets/metadata cross the real worker/authenticated HTTP boundary",
  { timeout: 15000 },
  verifyVernier,
);
