import assert from "node:assert/strict";
import { mkdtemp, writeFile, unlink, rmdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  kistlerDatDevice,
  openKistlerDatFile,
} from "health-codec-node/kistler";
import { KistlerError } from "health-codec/files/kistler";
import { createHealthApi } from "health-codec/api";
import { dat, options } from "./kistler.mjs";
const dir = await mkdtemp(join(tmpdir(), "installed-kistler-")),
  path = join(dir, "synthetic.dat");
try {
  await writeFile(path, dat());
  const d = createHealthApi({
    plate: kistlerDatDevice(
      { activity: true, profile: true, force: [{ channel: 4, unit: "lbf" }] },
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
    assert.ok(Number.isNaN(f.raw.values[2]));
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
    openKistlerDatFile({ ...options, path, maxRows: 0 }),
    (e) => e instanceof KistlerError && e.code === "capacity",
  );
  const entry = import.meta.resolve("health-codec/files/kistler"),
    a = JSON.parse(
      await readFile(new URL("../../kistler-step2-audit.json", entry), "utf8"),
    );
  assert.equal(a.completedSteps, 2);
  const final = JSON.parse(
    await readFile(new URL("../../kistler-final-audit.json", entry), "utf8"),
  );
  assert.equal(final.completedSteps, 3);
  assert.equal(final.validation.totalFocusedTests, 38);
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
