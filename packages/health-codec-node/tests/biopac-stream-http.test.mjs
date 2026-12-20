import test from "node:test";
import { verifyBiopacStream } from "./biopac-stream-proof.mjs";
test(
  "BIOPAC reverse-TCP worker streams exact native mixed-rate arrays through authenticated worker HTTP",
  { timeout: 10000 },
  verifyBiopacStream,
);
