import test from "node:test";
import { proveDsiManagementHttp } from "./dsi-sdk-management-http-proof.mjs";
test(
  "idle DSI native metadata,impedance and original logs cross authenticated worker HTTP with explicit control allowlist",
  { timeout: 15000 },
  proveDsiManagementHttp,
);
