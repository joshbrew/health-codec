import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { openAmtiBsf, AmtiError } from "health-codec/files/amti";
import { bsf, options } from "./amti.mjs";
const c = await openAmtiBsf(bsf(), options);
try {
  const r = await c.read();
  assert.equal(r.header.version, 105);
  assert.equal(r.header.instruments[0].sens.length, 32);
  assert.equal(r.source.targetUserId, "authorized-person");
  assert.ok(Number.isNaN(r.values[1]));
  assert.equal(r.done, true);
  assert.equal(await c.read(), null);
} finally {
  assert.equal((await c.close()).hostSourceClosed, false);
}
await assert.rejects(
  openAmtiBsf(bsf(), { ...options, profile: "bsf100" }),
  (e) => e instanceof AmtiError && e.code === "input",
);
const entry = import.meta.resolve("health-codec/files/amti"),
  a = JSON.parse(
    await readFile(new URL("../../evidence/audits/amti-step1-audit.json", entry), "utf8"),
  );
assert.equal(a.completedSteps, 1);
console.log(
  JSON.stringify({
    nativeHeadersAndValues: true,
    authorizedSource: true,
    finiteEof: true,
    canonicalErrorIdentity: true,
    auditPackaged: true,
    optionalBackendsInstalled: 0,
    vendorCodeExecuted: false,
    physicalHardware: false,
  }),
);
