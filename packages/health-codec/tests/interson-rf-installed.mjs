import { proveIntersonRf } from "./interson-rf-proof.mjs";
console.log(
  JSON.stringify(
    await proveIntersonRf(() => import("health-codec/local/interson")),
  ),
);
