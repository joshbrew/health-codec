import { proveCircular } from "./circular-proof.mjs";
console.log(
  JSON.stringify(
    await proveCircular(
      () => import("health-codec/local/circular"),
      () => import("health-codec/api"),
    ),
  ),
);
