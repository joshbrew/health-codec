import test from "node:test";
import { proveApexHttp } from "./tmsi-apex-http-proof.mjs";
test(
  "APEX ctypes owner and authenticated worker HTTP retain raw signal words and tagged complex impedance",
  { timeout: 15000 },
  proveApexHttp,
);
