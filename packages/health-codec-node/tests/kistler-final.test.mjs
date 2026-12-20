import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, unlink, rmdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { openKistlerDatFile } from "health-codec-node/kistler";
import { dat, options } from "../../health-codec/tests/fixtures/kistler.mjs";
async function file(bytes, run) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-kistler-final-")),
    path = join(dir, "synthetic.dat");
  await writeFile(path, bytes);
  try {
    return await run(path);
  } finally {
    await unlink(path);
    await rmdir(dir);
  }
}
test("8192-row file worker retains all65536 cells and exact planar bytes with one worker and no idle requests", () =>
  file(dat({ rows: 8192 }), async (path) => {
    const original = await readFile(path),
      sha = (b) => createHash("sha256").update(b).digest("hex"),
      c = await openKistlerDatFile({ ...options, path, batchRows: 128 }),
      id = c.stats().workerThreadId,
      h = c.metadata();
    // Full reconstruction is test-only;production retains no sample history.
    const rebuilt = new Uint8Array(original.length - h.dataOffset);
    let rows = 0,
      batches = 0,
      cells = 0;
    try {
      assert.equal(c.stats().readRequests, 0);
      for (let b; (b = await c.read()) !== null;) {
        assert.equal(b.header, h);
        assert.equal(b.rowStart, rows);
        assert.equal(c.stats().workerThreadId, id);
        assert.equal(b.layout, "channel-major");
        for (const r of b.ranges) {
          const raw = b.raw.subarray(
            r.batchByteOffset,
            r.batchByteOffset + r.length,
          );
          assert.deepEqual(
            Buffer.from(raw),
            original.subarray(r.fileOffset, r.fileOffset + r.length),
          );
          rebuilt.set(raw, r.fileOffset - h.dataOffset);
          const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
          for (let j = 0; j < b.rows; j++) {
            assert.ok(
              Object.is(
                b.values[r.channel * b.rows + j],
                v.getFloat32(j * 4, true),
              ),
            );
            cells++;
          }
        }
        rows += b.rows;
        batches++;
      }
      assert.equal(rows, 8192);
      assert.equal(cells, 65536);
      assert.equal(batches, 64);
      assert.equal(sha(rebuilt), sha(original.subarray(h.dataOffset)));
      const requests = c.stats().readRequests;
      await new Promise((r) => setTimeout(r, 15));
      assert.equal(c.stats().readRequests, requests);
    } finally {
      assert.deepEqual(await c.close(), {
        forced: false,
        workerExited: true,
        fileClosed: true,
      });
    }
    assert.equal(c.stats().workerExited, true);
    assert.equal(sha(await readFile(path)), sha(original));
  }));
test("abort during an admitted planar read waits for actual worker exit and permits immediate reopen", () =>
  file(dat(), async (path) => {
    const a = new AbortController(),
      c = await openKistlerDatFile({ ...options, path, signal: a.signal }),
      rejected = assert.rejects(c.read(), (e) => e.code === "aborted");
    a.abort();
    await rejected;
    assert.deepEqual(await c.close(), {
      forced: true,
      workerExited: true,
      fileClosed: false,
    });
    assert.equal(c.stats().workerExited, true);
    const reopened = await openKistlerDatFile({ ...options, path });
    assert.equal((await reopened.read()).rows, 3);
    assert.equal((await reopened.close()).fileClosed, true);
  }));
