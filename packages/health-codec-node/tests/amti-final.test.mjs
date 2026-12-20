import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, unlink, rmdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { openAmtiBsfFile } from "health-codec-node/amti";
import { bsf, options } from "../../health-codec/tests/fixtures/amti.mjs";
async function file(bytes, run) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-amti-final-")),
    path = join(dir, "synthetic.bsf");
  await writeFile(path, bytes);
  try {
    return await run(path);
  } finally {
    await unlink(path);
    await rmdir(dir);
  }
}
test("8192-row worker route retains all raw words with one worker,no idle pulls and acknowledged FD close", () =>
  file(bsf({ rows: 8192 }), async (path) => {
    const original = await readFile(path),
      sha = (b) => createHash("sha256").update(b).digest("hex"),
      c = await openAmtiBsfFile({ ...options, path, batchRows: 128 }),
      id = c.stats().workerThreadId;
    let rows = 0,
      batches = 0;
    const data = createHash("sha256");
    try {
      assert.equal(c.stats().readRequests, 0);
      const h = c.metadata();
      for (let b; (b = await c.read()) !== null;) {
        assert.equal(b.header, h);
        assert.equal(b.rowStart, rows);
        assert.equal(c.stats().workerThreadId, id);
        rows += b.rows;
        batches++;
        data.update(b.raw);
      }
      assert.equal(rows, 8192);
      assert.equal(batches, 64);
      assert.equal(data.digest("hex"), sha(original.subarray(h.dataOffset)));
      const requests = c.stats().readRequests;
      await new Promise((r) => setTimeout(r, 20));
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
test("abort during an admitted worker read awaits actual exit and allows immediate reopen", () =>
  file(bsf(), async (path) => {
    const control = new AbortController(),
      c = await openAmtiBsfFile({ ...options, path, signal: control.signal });
    const rejected = assert.rejects(c.read(), (e) => e.code === "aborted");
    control.abort();
    await rejected;
    assert.deepEqual(await c.close(), {
      forced: true,
      workerExited: true,
      fileClosed: false,
    });
    assert.equal(c.stats().workerExited, true);
    const reopened = await openAmtiBsfFile({ ...options, path });
    assert.equal((await reopened.read()).rows, 3);
    assert.equal((await reopened.close()).fileClosed, true);
  }));
