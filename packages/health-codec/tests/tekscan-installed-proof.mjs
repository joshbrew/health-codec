import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { openTekscanMovie } from "health-codec/files/tekscan";
import { source, expected, movie, bytes } from "./tekscan.mjs";
const c = await openTekscanMovie(bytes(movie()), { source, expected });
try {
  assert.equal((await c.read()).frame.cells[0], "B");
  const last = await c.read();
  assert.equal(last.frame.cells[0], 9007199254740993n);
  assert.equal(last.done, true);
  assert.equal(await c.read(), null);
} finally {
  await c.close();
}
const entry = import.meta.resolve("health-codec/files/tekscan");
const audit = JSON.parse(
  await readFile(new URL("../../evidence/audits/tekscan-step1-audit.json", entry), "utf8"),
);
assert.equal(audit.completedSteps, 1);
assert.equal(audit.validation.referenceFrames, 514);
assert.match(
  await readFile(new URL("../../docs/motion/TEKSCAN.md", entry), "utf8"),
  /No PSI-to-kPa conversion/,
);
console.log(
  JSON.stringify({
    nativeMovieCellsAndEof: true,
    guideAndAuditPackaged: true,
    optionalBackendsInstalled: 0,
    physicalHardware: false,
  }),
);
