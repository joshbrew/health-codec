import assert from "node:assert/strict";
import { mkdtemp, writeFile, unlink, rmdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { amtiBsfDevice, openAmtiBsfFile } from "health-codec-node/amti";
import { AmtiError } from "health-codec/files/amti";
import { createHealthApi } from "health-codec/api";
import { bsf, options } from "./amti.mjs";
const dir = await mkdtemp(join(tmpdir(), "installed-amti-")),
  path = join(dir, "synthetic.bsf");
try {
  await writeFile(path, bsf());
  const d = createHealthApi({
    plate: amtiBsfDevice(
      { activity: true, profile: true, force: [{ column: 4, unit: "lbf" }] },
      { ...options, path, batchRows: 2 },
    ),
  }).device("plate");
  await assert.rejects(d.start({ path: "replacement" }));
  await d.start({});
  try {
    await d.getProfile();
    assert.equal(d.api.connection().stats().readRequests, 0);
    const f = await d.getForce();
    assert.equal(f.data.force.values, f.raw.values);
    assert.equal(f.data.force.channels[0].unit, "lbf");
    assert.ok(Number.isNaN(f.raw.values[1]));
    assert.equal((await d.getActivity()).raw.done, true);
  } finally {
    await d.disconnect();
  }
  assert.deepEqual(d.api.lastCloseResult, {
    forced: false,
    workerExited: true,
    fileClosed: true,
  });
  await assert.rejects(
    openAmtiBsfFile({ ...options, path, maxRows: 0 }),
    (e) => e instanceof AmtiError && e.code === "capacity",
  );
  const entry = import.meta.resolve("health-codec/files/amti"),
    a = JSON.parse(
      await readFile(new URL("../../amti-step2-audit.json", entry), "utf8"),
    );
  assert.equal(a.completedSteps, 2);
  const final = JSON.parse(
    await readFile(new URL("../../amti-final-audit.json", entry), "utf8"),
  );
  assert.equal(final.completedSteps, 3);
  assert.equal(final.validation.totalFocusedTests, 39);
  console.log(
    JSON.stringify({
      actualReadonlyWorker: true,
      commonAndConcreteNativeHandles: true,
      hostPinsAndCanonicalError: true,
      nativeDataAndEof: true,
      sharedMatrix: true,
      acknowledgedWorkerExit: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    }),
  );
} finally {
  await unlink(path);
  await rmdir(dir);
}
