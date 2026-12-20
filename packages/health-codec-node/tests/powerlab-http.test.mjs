import test from "node:test";
import { verifyPowerLab } from "./powerlab-proof.mjs";
import { pythonExecutable } from "./labchart-test-runtime.mjs";
test(
  "LabChart isolated STA/native arrays and comments pass acquisition worker and authenticated HTTP",
  { timeout: 10000 },
  () => verifyPowerLab(pythonExecutable),
);
