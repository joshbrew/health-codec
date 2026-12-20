import { proveClariusSidecars } from "./clarius-sidecar-proof.mjs";
console.log(
  JSON.stringify(
    await proveClariusSidecars(
      () => import("health-codec/files/clarius"),
      () => import("health-codec/api"),
    ),
  ),
);
