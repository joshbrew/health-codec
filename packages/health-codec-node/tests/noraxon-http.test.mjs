import test from "node:test";
import { verifyNoraxon } from "./noraxon-proof.mjs";
test(
  "Noraxon real HTTP source through acquisition worker and authenticated canonical-wire server",
  { timeout: 15000 },
  async () => {
    await verifyNoraxon();
  },
);
