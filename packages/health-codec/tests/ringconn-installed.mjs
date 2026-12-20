import { proveRingConn } from "./ringconn-proof.mjs";
const proof = await proveRingConn(
  () => import("health-codec/local/ringconn"),
  () => import("health-codec/api"),
);
console.log(JSON.stringify(proof));
