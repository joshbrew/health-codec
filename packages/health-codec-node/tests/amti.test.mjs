import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  writeFile,
  readFile,
  appendFile,
  unlink,
  rmdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { openAmtiBsfFile, amtiBsfDevice } from "health-codec-node/amti";
import { AmtiError } from "health-codec/files/amti";
import { createHealthApi } from "health-codec/api";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { bsf, options } from "../../health-codec/tests/fixtures/amti.mjs";
async function file(run) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-amti-")),
    path = join(dir, "original.bsf");
  await writeFile(path, bsf());
  try {
    return await run(path);
  } finally {
    await unlink(path);
    await rmdir(dir);
  }
}
const config = (path) => ({ ...options, path, batchRows: 2 });
const code = (c) => (e) => e instanceof AmtiError && e.code === c;
test("Node registration is inert and startup cannot replace host path/source/limits", async () => {
  const path = join(process.cwd(), "not-opened.bsf"),
    d = createHealthApi({
      plate: amtiBsfDevice({ profile: true }, config(path)),
    }).device("plate");
  for (const input of [
    { path: "replacement" },
    { source: { targetUserId: "other" } },
    { batchRows: 100 },
  ])
    await assert.rejects(d.start(input));
  assert.throws(
    () => amtiBsfDevice({ profile: true }, config("relative.bsf")),
    code("input"),
  );
});
test("readonly worker preserves full native metadata,typed arrays and original IEEE bits", () =>
  file(async (path) => {
    const c = await openAmtiBsfFile(config(path));
    try {
      assert.equal(c.metadata().instruments[0].sens.length, 32);
      assert.ok(Object.isFrozen(c.metadata().main));
      assert.equal(c.stats().readRequests, 0);
      const a = await c.read();
      assert.ok(a.values instanceof Float64Array);
      assert.ok(Object.is(a.values[0], -0));
      assert.ok(Number.isNaN(a.values[1]));
      assert.equal(
        new DataView(a.raw.buffer).getBigUint64(8, true),
        0x7ff8000000001234n,
      );
      assert.equal(a.header, c.metadata());
      assert.equal(a.header.instruments[0].raw.buffer, a.header.raw.buffer);
    } finally {
      assert.deepEqual(await c.close(), {
        forced: false,
        workerExited: true,
        fileClosed: true,
      });
    }
  }));
test("profile has no worker reads and common force shares native matrix references", () =>
  file(async (path) => {
    const d = createHealthApi({
      plate: amtiBsfDevice(
        { profile: true, force: [{ column: 4, unit: "lbf" }] },
        config(path),
      ),
    }).device("plate");
    await d.start({});
    try {
      await d.getProfile();
      assert.equal(d.api.connection().stats().readRequests, 0);
      const r = await d.getForce();
      assert.equal(r.status, "ok");
      assert.equal(r.data.force.values, r.raw.values);
      assert.equal(r.data.force.values[4], 4.125);
      assert.equal(r.data.force.channels[0].unit, "lbf");
    } finally {
      await d.disconnect();
    }
    assert.equal(d.api.lastCloseResult.fileClosed, true);
  }));
test("finite streams stop without idle requests and leave the file hash unchanged", () =>
  file(async (path) => {
    const hash = (b) => createHash("sha256").update(b).digest("hex"),
      before = hash(await readFile(path)),
      d = createHealthApi({
        plate: amtiBsfDevice({ activity: true }, config(path)),
      }).device("plate");
    await d.start({});
    let n = 0;
    try {
      for await (const r of d.stream("activity")) n += r.raw.rows;
      assert.equal(n, 3);
      const requests = d.api.connection().stats().readRequests;
      await new Promise((r) => setTimeout(r, 20));
      assert.equal(d.api.connection().stats().readRequests, requests);
      assert.equal((await d.getActivity()).status, "source-error");
    } finally {
      await d.disconnect();
    }
    assert.equal(hash(await readFile(path)), before);
  }));
test("overlapping native reads reject busy without disturbing the admitted batch", () =>
  file(async (path) => {
    const c = await openAmtiBsfFile(config(path));
    try {
      const a = c.read();
      await assert.rejects(c.read(), code("busy"));
      assert.equal((await a).rowStart, 0);
      assert.equal((await c.read()).rowStart, 2);
    } finally {
      await c.close();
    }
  }));
test("file mutation is detected before the next range and native cleanup exits", () =>
  file(async (path) => {
    const c = await openAmtiBsfFile(config(path));
    await appendFile(path, new Uint8Array([1]));
    await assert.rejects(c.read(), code("format"));
    const r = await c.close();
    assert.equal(r.workerExited, true);
    assert.equal(c.stats().workerExited, true);
  }));
test("pre-abort and startup abort/deadline await worker teardown and allow reopen", () =>
  file(async (path) => {
    const a = new AbortController();
    a.abort();
    await assert.rejects(
      openAmtiBsfFile({ ...config(path), signal: a.signal }),
      code("aborted"),
    );
    const b = new AbortController(),
      opening = openAmtiBsfFile({ ...config(path), signal: b.signal }),
      rejected = assert.rejects(opening, code("aborted"));
    b.abort();
    await rejected;
    await assert.rejects(
      openAmtiBsfFile({ ...config(path), requestTimeoutMs: 1 }),
      code("deadline"),
    );
    const c = await openAmtiBsfFile(config(path));
    assert.equal((await c.read()).rows, 2);
    assert.equal((await c.close()).fileClosed, true);
  }));
test("close with a pending read rejects the reader and reports forced actual worker exit", () =>
  file(async (path) => {
    const c = await openAmtiBsfFile(config(path)),
      reading = c.read(),
      rejected = assert.rejects(reading, code("closed"));
    const r = await c.close();
    await rejected;
    assert.equal(r.forced, true);
    assert.equal(r.workerExited, true);
    assert.equal(r.fileClosed, false);
  }));
test("header layout and parser bounds failures return canonical public errors", () =>
  file(async (path) => {
    await assert.rejects(
      openAmtiBsfFile({ ...config(path), maxRows: 2 }),
      code("capacity"),
    );
    const b = bsf();
    new DataView(b.buffer).setInt32(0, 100, true);
    await writeFile(path, b);
    await assert.rejects(openAmtiBsfFile(config(path)), code("unsupported"));
  }));
test("authenticated acquisition-worker HTTP preserves native values,identity and host policy", () =>
  file(async (path) => {
    const moduleUrl = new URL("./amti-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("path", path);
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "authorized-owner",
      deviceIds: ["plate"],
      sockets: false,
      allowedOrigins: [],
    });
    let client, d;
    try {
      assert.equal(
        (
          await fetch(host.url, {
            method: "POST",
            body: encodeHealthWire({ operation: "list" }),
          })
        ).status,
        401,
      );
      client = await connectHealthServer(host.url, { token: host.token });
      d = await client.start("plate", {
        path: "replacement",
        source: { targetUserId: "other" },
      });
      const p = await d.getProfile();
      assert.equal(p.data.profile.version, 105);
      const f = await d.getForce();
      assert.equal(f.raw.source.targetUserId, "authorized-owner");
      assert.equal(f.data.force.values, f.raw.values);
      assert.equal(f.data.force.header, f.raw.header);
      assert.equal(f.data.force.channels[0].unit, "lbf");
      assert.equal(
        new DataView(f.raw.raw.buffer, f.raw.raw.byteOffset).getBigUint64(
          8,
          true,
        ),
        0x7ff8000000001234n,
      );
      const a = await d.getActivity();
      assert.equal(a.raw.done, true);
      assert.equal(a.raw.rowStart, 2);
      await d.disconnect();
      d = undefined;
    } finally {
      await d?.disconnect();
      await client?.close();
      assert.equal((await host.close()).forced, false);
    }
  }));
