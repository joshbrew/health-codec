import { proveOpenLifuSession } from "./openlifu-session-proof.mjs";
console.log(
  JSON.stringify(
    await proveOpenLifuSession(
      () => import("health-codec/local/openlifu"),
      () => import("health-codec/api"),
    ),
  ),
);
