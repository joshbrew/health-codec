import { proveClarius } from "./clarius-proof.mjs";
console.log(
  JSON.stringify(
    await proveClarius(
      () => import("health-codec/files/clarius"),
      () => import("health-codec/api"),
    ),
  ),
);
