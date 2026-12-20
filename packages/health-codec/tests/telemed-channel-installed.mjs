import { proveTelemedChannel } from "./telemed-channel-proof.mjs";
console.log(
  JSON.stringify(
    await proveTelemedChannel(
      () => import("health-codec/files/telemed"),
      () => import("health-codec/api"),
    ),
  ),
);
