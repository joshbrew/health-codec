import { proveClariusCast } from "./clarius-cast-proof.mjs";
console.log(
  JSON.stringify(
    await proveClariusCast(
      () => import("health-codec/local/clarius"),
      () => import("health-codec/api"),
    ),
  ),
);
