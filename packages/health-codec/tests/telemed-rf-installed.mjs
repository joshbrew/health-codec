import { proveTelemedRf } from "./telemed-rf-proof.mjs";
console.log(
  JSON.stringify(
    await proveTelemedRf(
      () => import("health-codec/files/telemed"),
      () => import("health-codec/api"),
    ),
  ),
);
