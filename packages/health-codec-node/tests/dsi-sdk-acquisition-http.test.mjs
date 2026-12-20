import test from "node:test";
import { proveDsiSdkHttp } from "./dsi-sdk-acquisition-http-proof.mjs";
test(
  "DSI foreground C callbacks preserve full native doubles/text/clocks through authenticated worker HTTP",
  { timeout: 15000 },
  proveDsiSdkHttp,
);
