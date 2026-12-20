import test from "node:test";
import { proveApexManagementHttp } from "./tmsi-apex-management-http-proof.mjs";
test(
  "APEX idle settings,file metadata and original stored samples cross authenticated worker HTTP with explicit command allowlist",
  { timeout: 15000 },
  proveApexManagementHttp,
);
