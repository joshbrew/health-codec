import test from "node:test";
import { verifyNeuroelectrics } from "./neuroelectrics-proof.mjs";
test(
  "EASY full native columns/metadata, motion rate and finite source pass acquisition worker/authenticated HTTP without backends",
  { timeout: 10000 },
  verifyNeuroelectrics,
);
