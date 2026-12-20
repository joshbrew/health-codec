import test from "node:test";
import { verifyGlasses3 } from "./tobii-glasses3-proof.mjs";
test(
  "Glasses3 native JSON/eyes/motion/events survive existing acquisition worker/authenticated HTTP without backends",
  { timeout: 15000 },
  verifyGlasses3,
);
