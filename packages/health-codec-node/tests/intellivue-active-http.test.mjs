import test from "node:test";
import { proveIntellivueActiveHttp } from "./intellivue-active-http-proof.mjs";
test(
  "actual fixed-peer UDP through common getters and authenticated acquisition-worker HTTP",
  proveIntellivueActiveHttp,
);
