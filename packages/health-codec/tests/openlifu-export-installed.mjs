import { proveOpenLifuExports } from "./openlifu-export-proof.mjs";
console.log(
  JSON.stringify(
    await proveOpenLifuExports(
      () => import("health-codec/files/openlifu"),
      () => import("health-codec/api"),
    ),
  ),
);
