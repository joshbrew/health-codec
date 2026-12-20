import { proveSmartingHttp } from "./smarting-http-proof.mjs";
import { proveSmartingMarkersHttp } from "./smarting-markers-http-proof.mjs";
console.log(
  JSON.stringify({
    ...(await proveSmartingHttp()),
    ...(await proveSmartingMarkersHttp()),
  }),
);
