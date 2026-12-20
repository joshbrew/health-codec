import { proveCn } from "./cn-proof.mjs";
console.log(
  JSON.stringify(
    await proveCn(
      () => import("health-codec/clinical/sysmex-cn"),
      () => import("health-codec/api"),
      () => import("health-codec/clinical/astm"),
    ),
  ),
);
