import { proveIntersonSource } from "./interson-source-proof.mjs";
console.log(
  JSON.stringify(
    await proveIntersonSource(
      () => import("health-codec/local/interson"),
      () => import("health-codec/api"),
    ),
  ),
);
