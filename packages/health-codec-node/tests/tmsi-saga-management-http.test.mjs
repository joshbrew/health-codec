import test from "node:test";
import { proveSagaManagementHttp } from "./tmsi-saga-management-http-proof.mjs";
test(
  "SAGA idle native settings and stored records work through authenticated worker HTTP and command allowlist",
  { timeout: 15000 },
  proveSagaManagementHttp,
);
