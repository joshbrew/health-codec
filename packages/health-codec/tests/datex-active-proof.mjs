import { proveActiveDatex } from "./datex-active-browser-proof.mjs";
console.log(
  JSON.stringify(await proveActiveDatex((p) => import("health-codec/" + p))),
);
