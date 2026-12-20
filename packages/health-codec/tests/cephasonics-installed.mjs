import { proveCephasonics } from "./cephasonics-proof.mjs";
console.log(
  JSON.stringify(
    await proveCephasonics(() => import("health-codec/local/cephasonics")),
  ),
);
