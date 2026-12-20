import test from "node:test";
import { verifyGazepointBiometrics } from "./gazepoint-biometrics-proof.mjs";
test(
  "Gazepoint2021 TCP → worker → authorized HTTP preserves biometrics and fences tracker drift",
  { timeout: 15000 },
  verifyGazepointBiometrics,
);
