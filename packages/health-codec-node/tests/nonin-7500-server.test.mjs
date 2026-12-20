import test from "node:test";
import { verifyNonin7500 } from "./nonin-7500-proof.mjs";
test(
  "both Nonin7500-family models:TCP → separate worker → authenticated HTTP",
  { timeout: 15000 },
  verifyNonin7500,
);
