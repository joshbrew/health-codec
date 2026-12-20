import assert from "node:assert/strict";
import { mkdtemp, writeFile, unlink, rmdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  tekscanMovieDevice,
  openTekscanMovieFile,
} from "health-codec-node/tekscan";
import { createHealthApi } from "health-codec/api";
import { TekscanError } from "health-codec/files/tekscan";
import { movie, source, expected } from "./tekscan.mjs";
const dir = await mkdtemp(join(tmpdir(), "installed-tekscan-")),
  path = join(dir, "synthetic.csv");
try {
  await writeFile(path, movie());
  const d = createHealthApi({
    foot: tekscanMovieDevice(
      { activity: true, profile: true, pressure: { unit: "PSI" } },
      { path, source, expected },
    ),
  }).device("foot");
  await assert.rejects(d.start({ path: "replacement" }));
  await d.start({});
  try {
    assert.equal((await d.getProfile()).status, "ok");
    assert.equal(d.api.connection().stats().frameReadRequests, 0);
    const a = await d.getPressure(),
      b = await d.getActivity();
    assert.equal(a.raw.frame.cells[0], "B");
    assert.ok(Object.is(a.raw.frame.cells[2], -0));
    assert.equal(b.raw.frame.cells[0], 9007199254740993n);
    assert.equal(b.raw.frame.cells[2], "");
    assert.equal(b.raw.done, true);
  } finally {
    await d.disconnect();
  }
  assert.deepEqual(d.api.lastCloseResult, {
    forced: false,
    workerExited: true,
  });
  await assert.rejects(
    openTekscanMovieFile({ path, source, expected, maxCells: 0 }),
    (e) => e instanceof TekscanError,
  );
  const entry = import.meta.resolve("health-codec/files/tekscan"),
    audit = JSON.parse(
      await readFile(new URL("../../tekscan-final-audit.json", entry), "utf8"),
    );
  assert.equal(audit.completedSteps, 3);
  assert.equal(audit.status, "partial_gated");
  console.log(
    JSON.stringify({
      actualReadonlyWorker: true,
      commonHandlesAndHostPins: true,
      nativeCellsAndEof: true,
      canonicalErrorIdentity: true,
      acknowledgedWorkerExit: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    }),
  );
} finally {
  await unlink(path);
  await rmdir(dir);
}
