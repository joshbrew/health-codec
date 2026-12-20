import test from "node:test";
import { proveNeuroelectricsTcpHttp } from "./neuroelectrics-tcp-http-proof.mjs";
test(
  "NIC TCP signed data, raw bytes and granted markers pass authenticated acquisition worker HTTP",
  { timeout: 15000 },
  proveNeuroelectricsTcpHttp,
);
