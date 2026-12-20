import { proveMoticonEndpointHttp } from "./moticon-endpoint-http-proof.mjs";
import { proveMoticonEndpointShutdown } from "./moticon-endpoint-shutdown-proof.mjs";
console.log(
  JSON.stringify({
    ...(await proveMoticonEndpointHttp()),
    workerShutdown: await proveMoticonEndpointShutdown(),
  }),
);
