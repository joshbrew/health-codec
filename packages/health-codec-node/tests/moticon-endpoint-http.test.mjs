import test from "node:test";
import { proveMoticonEndpointHttp } from "./moticon-endpoint-http-proof.mjs";
test(
  "Moticon incoming TCP opaque envelopes and host policy pass authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  proveMoticonEndpointHttp,
);
