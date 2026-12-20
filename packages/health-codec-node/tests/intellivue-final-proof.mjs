import { proveIntellivueActiveHttp } from "./intellivue-active-http-proof.mjs";
import { proveIntellivueFinalHttp } from "./intellivue-final-http-proof.mjs";
console.log(
  JSON.stringify({
    ...(await proveIntellivueActiveHttp()),
    ...(await proveIntellivueFinalHttp()),
  }),
);
