import { proveSamsungHistory } from "./samsung-history-proof.mjs";
console.log(
  JSON.stringify(
    await proveSamsungHistory(
      () => import("health-codec/local/samsung"),
      () => import("health-codec/api"),
    ),
  ),
);
