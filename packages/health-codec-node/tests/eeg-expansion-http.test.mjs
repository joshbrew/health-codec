import test from "node:test";
import { verifyEegExpansion } from "./eeg-expansion-proof.mjs";
test(
  "four new EEG profiles pass existing acquisition worker/authenticated HTTP with typed arrays and host pins",
  { timeout: 15000 },
  verifyEegExpansion,
);
