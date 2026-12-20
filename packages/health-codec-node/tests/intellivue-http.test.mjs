import test from "node:test";
import { proveIntellivueHttp } from "./intellivue-http-proof.mjs";
test(
  "IntelliVue common getters preserve native packet data over authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  proveIntellivueHttp,
);
