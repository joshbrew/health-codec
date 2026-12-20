import { MessageChannel } from "node:worker_threads";
import { proveAndroidActuatorPort } from "./android-actuator-port-proof.mjs";
const proof = await proveAndroidActuatorPort(
  () => import("health-codec/local/android-actuator-transport"),
  () => import("health-codec/local/android-vibrator"),
  () => import("health-codec/local/android-vibrator-manager"),
  () => import("./android-actuator-port-fixture.mjs"),
  () => import("./android-envelope-fixture.mjs"),
  MessageChannel,
);
console.log(JSON.stringify({ ...proof, strictInstalledDeclarations: true }));
