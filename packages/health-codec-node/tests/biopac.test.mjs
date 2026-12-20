import test from "node:test";
import { verifyBiopac } from "./biopac-proof.mjs";
test(
  "BIOPAC actual XML-RPC loopback passes acquisition worker and authenticated HTTP with host-owned source selection",
  { timeout: 10000 },
  verifyBiopac,
);
