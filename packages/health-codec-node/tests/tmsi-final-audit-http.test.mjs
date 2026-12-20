import test from "node:test";
import { proveTmsiDirectoryHttp } from "./tmsi-final-audit-http-proof.mjs";
for (const model of ["saga", "apex"])
  test(
    `${model} complete2000-record native list crosses authenticated worker HTTP without graph truncation`,
    { timeout: 15000 },
    () => proveTmsiDirectoryHttp(model),
  );
