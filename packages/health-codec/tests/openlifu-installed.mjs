import { proveOpenLifu } from "./openlifu-proof.mjs";
console.log(
  JSON.stringify(
    await proveOpenLifu(() => import("health-codec/local/openlifu")),
  ),
);
