import test from "node:test";
import { verifyViatom } from "./viatom-proof.mjs";
test(
  "Viatom live and finalized-file common getters cross authenticated acquisition-worker HTTP",
  verifyViatom,
);
