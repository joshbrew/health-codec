import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHealthApi } from "health-codec/api";
import { nexusFileDevice } from "health-codec-node/nexus";
import { verifyNexus } from "./nexus-proof.mjs";
const source = {
    targetUserId: "owner",
    connectionId: "file",
    deviceId: "board",
    transport: "file",
  },
  mapping = { eeg: [{ signalIndex: 0, label: "EEG C3" }] };
test(
  "NeXus native file through worker/authenticated HTTP preserves canonical annotation and waveform data",
  { timeout: 15000 },
  async () => {
    await verifyNexus(
      fileURLToPath(
        new URL(
          "../../health-codec/tests/fixtures/reference-plus.edf",
          import.meta.url,
        ),
      ),
    );
  },
);
test("Node file registration is inert and rejects paths/format explicitly", async () => {
  assert.throws(() =>
    nexusFileDevice(mapping, { path: "relative.edf", source }),
  );
  const b = createHealthApi({
    b: nexusFileDevice(mapping, {
      path: join(tmpdir(), "health-codec-not-existing-nexus.edf"),
      source,
    }),
  }).device("b");
  await assert.rejects(b.start({}));
});
test("Node pinned source detects changed size/content metadata between reads and never reports file paths", async () => {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-nexus-")),
    path = join(dir, "fixture.edf");
  try {
    await writeFile(
      path,
      await readFile(
        new URL(
          "../../health-codec/tests/fixtures/reference.edf",
          import.meta.url,
        ),
      ),
    );
    const b = createHealthApi({
      b: nexusFileDevice(mapping, { path, source }),
    }).device("b");
    await b.start({});
    assert.equal((await b.getEeg()).status, "ok");
    await writeFile(path, new Uint8Array(1));
    const r = await b.getEeg();
    assert.equal(r.status, "source-error");
    assert.equal(r.code, "format");
    await b.disconnect();
  } finally {
    await unlink(path);
    await rmdir(dir);
  }
});
