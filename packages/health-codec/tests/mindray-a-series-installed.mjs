import { proveAseries } from "./mindray-a-series-proof.mjs";
console.log(
  JSON.stringify(
    await proveAseries(
      () => import("health-codec/clinical/mindray-a-series"),
      () => import("health-codec/api"),
    ),
  ),
);
