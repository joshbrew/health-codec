import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { openKistlerDat, KistlerError } from "health-codec/files/kistler";
import { dat, options } from "./kistler.mjs";
const c = await openKistlerDat(new Blob([dat()]), { ...options, batchRows: 2 });
try {
  const h = c.metadata(),
    a = await c.read();
  assert.equal(h.device.scaleValues.length, 16);
  assert.equal(a.header, h);
  assert.ok(Object.is(a.values[0], -0));
  assert.ok(Number.isNaN(a.values[2]));
  assert.equal(new DataView(a.raw.buffer).getUint32(8, true), 0x7fc12345);
  assert.equal((await c.read()).done, true);
  assert.equal(await c.read(), null);
} finally {
  assert.equal((await c.close()).hostSourceClosed, false);
}
await assert.rejects(
  openKistlerDat(dat(), { ...options, profile: "auto" }),
  (e) => e instanceof KistlerError && e.code === "input",
);
const audit = JSON.parse(
  await readFile(
    new URL(
      "../../evidence/audits/kistler-step1-audit.json",
      import.meta.resolve("health-codec/files/kistler"),
    ),
    "utf8",
  ),
);
assert.equal(audit.completedSteps, 1);
console.log(
  JSON.stringify({
    nativeHeadersAndValues: true,
    finiteEof: true,
    canonicalError: true,
    auditPackaged: true,
    optionalBackendsInstalled: 0,
    vendorCodeExecuted: false,
    physicalHardware: false,
  }),
);
