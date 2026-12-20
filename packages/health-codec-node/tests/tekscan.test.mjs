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
import {
  openTekscanMovieFile,
  tekscanMovieDevice,
} from "health-codec-node/tekscan";
import { createHealthApi } from "health-codec/api";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import {
  movie,
  source,
  expected,
} from "../../health-codec/tests/fixtures/tekscan.mjs";
async function file(run) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-tekscan-")),
    path = join(dir, "original.csv");
  await writeFile(path, movie());
  try {
    return await run(path);
  } finally {
    await unlink(path);
    await rmdir(dir);
  }
}
const options = (path) => ({ path, source, expected });
test("host-pinned registration is inert and runtime setup cannot replace path,source or limits", async () => {
  const p =
      process.platform === "win32"
        ? "C:/not-opened-tekscan.csv"
        : "/not-opened-tekscan.csv",
    d = createHealthApi({
      foot: tekscanMovieDevice({ activity: true }, options(p)),
    }).device("foot");
  for (const setup of [
    { path: "replacement" },
    { source: { ...source, targetUserId: "other" } },
    { maxBytes: 1 },
  ])
    await assert.rejects(d.start(setup));
  assert.throws(() =>
    tekscanMovieDevice({ activity: true }, options("relative.csv")),
  );
});
test("actual readonly worker preserves native metadata,cells,timing and clean acknowledged exit", () =>
  file(async (path) => {
    const before = createHash("sha256")
        .update(await readFile(path))
        .digest("hex"),
      c = await openTekscanMovieFile(options(path));
    try {
      assert.ok(c.stats().workerThreadId > 0);
      assert.equal(c.stats().frameReadRequests, 0);
      const a = await c.read(),
        b = await c.read();
      assert.equal(a.header, c.metadata());
      assert.equal(a.frame.cells[0], "B");
      assert.ok(Object.is(a.frame.cells[2], -0));
      assert.ok(Number.isNaN(a.frame.cells[4]));
      assert.equal(a.frame.cells[5], Infinity);
      assert.equal(b.frame.cells[0], 9007199254740993n);
      assert.equal(b.frame.cells[2], "");
      assert.equal(b.frame.elapsedSeconds, undefined);
      assert.equal(b.done, true);
      assert.equal(await c.read(), null);
      assert.ok(Object.isFrozen(a.frame.cells));
    } finally {
      const closing = c.close();
      await assert.rejects(c.read(), (e) => e.code === "closed");
      assert.deepEqual(await closing, { forced: false, workerExited: true });
      assert.equal(c.stats().workerExited, true);
    }
    assert.equal(
      createHash("sha256")
        .update(await readFile(path))
        .digest("hex"),
      before,
    );
  }));
test("common file workflow leaves profile and idle periods without waveform reads", () =>
  file(async (path) => {
    const input = {
        ...options(path),
        source: { ...source },
        expected: { ...expected },
      },
      d = createHealthApi({
        foot: tekscanMovieDevice(
          { profile: true, pressure: { unit: "PSI" }, activity: true },
          input,
        ),
      }).device("foot");
    input.path = "changed";
    input.source.targetUserId = "changed";
    input.expected.hardware = "changed";
    await d.start({});
    try {
      await d.getProfile();
      const native = d.api.connection();
      assert.equal(native.stats().frameReadRequests, 0);
      assert.equal((await d.getPressure()).raw.frame.number, 1);
      const numbers = [];
      for await (const r of d.stream("activity"))
        numbers.push(r.raw.frame.number);
      assert.deepEqual(numbers, [2]);
      const before = native.stats().frameReadRequests;
      await new Promise((r) => setTimeout(r, 20));
      assert.equal(native.stats().frameReadRequests, before);
    } finally {
      await d.disconnect();
    }
    assert.deepEqual(d.api.lastCloseResult, {
      forced: false,
      workerExited: true,
    });
  }));
test("wrong native ownership pins reject startup;invalid data properties reject before worker creation", () =>
  file(async (path) => {
    await assert.rejects(
      openTekscanMovieFile({
        ...options(path),
        expected: { ...expected, hardware: "other" },
      }),
    );
    let calls = 0;
    assert.throws(() =>
      tekscanMovieDevice(
        { activity: true },
        {
          ...options(path),
          get path() {
            calls++;
            return path;
          },
        },
      ),
    );
    assert.equal(calls, 0);
    assert.throws(() =>
      tekscanMovieDevice(
        { activity: true },
        { ...options(path), requestTimeoutMs: 0 },
      ),
    );
  }));
test("file size/identity/mtime drift fails the pinned range reader", () =>
  file(async (path) => {
    const c = await openTekscanMovieFile({ ...options(path), chunkBytes: 1 });
    await appendFile(path, "changed");
    await assert.rejects(c.read());
    const result = await c.close();
    assert.equal(result.workerExited, true);
    assert.equal(c.closed, true);
  }));
test("abort fences pending worker reads and forced cleanup waits for actual exit", () =>
  file(async (path) => {
    const signal = new AbortController(),
      c = await openTekscanMovieFile({
        ...options(path),
        signal: signal.signal,
      });
    const read = c.read(),
      failed = assert.rejects(read, (e) => e.code === "aborted");
    signal.abort();
    await failed;
    assert.deepEqual(await c.close(), { forced: true, workerExited: true });
    assert.equal(c.stats().workerExited, true);
    const early = new AbortController();
    early.abort();
    await assert.rejects(
      openTekscanMovieFile({ ...options(path), signal: early.signal }),
      (e) => e.code === "aborted",
    );
  }));
test("whole-operation startup deadline terminates and awaits the file worker", () =>
  file(async (path) => {
    await assert.rejects(
      openTekscanMovieFile({ ...options(path), requestTimeoutMs: 1 }),
      (e) => e.code === "deadline",
    );
  }));
test("authenticated worker HTTP preserves native values and enforces host-fixed empty setup", () =>
  file(async (path) => {
    const moduleUrl = new URL("./tekscan-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("path", path);
    let host, client, session;
    try {
      host = await startHealthDemoWorker({
        moduleUrl,
        ownerId: "authorized-owner",
        deviceIds: ["foot"],
        sockets: false,
        allowedOrigins: [],
      });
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
      session = await client.start("foot", {
        path: "replacement",
        source: { targetUserId: "other" },
      });
      const profile = await session.getProfile();
      assert.equal(profile.status, "ok");
      const a = await session.getPressure(),
        b = await session.getActivity();
      assert.equal(a.raw.source.targetUserId, "authorized-owner");
      assert.equal(a.data.pressure.frame.cells[0], "B");
      assert.ok(Object.is(a.raw.frame.cells[2], -0));
      assert.ok(Number.isNaN(a.raw.frame.cells[4]));
      assert.equal(b.raw.frame.cells[0], 9007199254740993n);
      assert.equal(b.raw.frame.cells[2], "");
      assert.equal(b.raw.done, true);
      await assert.rejects(
        session.command("read", { path: "other" }),
        (e) => e.code === "forbidden",
      );
      await session.disconnect();
      session = undefined;
      await client.close();
      client = undefined;
      assert.equal((await host.stats()).pending, 0);
      assert.equal((await host.close()).forced, false);
      host = undefined;
    } finally {
      await session?.disconnect().catch(() => {});
      await client?.close().catch(() => {});
      await host?.close();
    }
  }));

test("overlapping native reads fail busy without disturbing the admitted reader", () =>
  file(async (path) => {
    const c = await openTekscanMovieFile(options(path));
    try {
      const first = c.read();
      await assert.rejects(c.read(), (e) => e.code === "busy");
      assert.equal((await first).frame.number, 1);
      assert.equal((await c.read()).frame.number, 2);
      assert.equal(c.stats().frameReadRequests, 2);
    } finally {
      assert.deepEqual(await c.close(), { forced: false, workerExited: true });
    }
  }));
test("abort during actual worker startup rejects only after owned worker teardown", () =>
  file(async (path) => {
    const control = new AbortController(),
      pending = openTekscanMovieFile({
        ...options(path),
        signal: control.signal,
      });
    const rejected = assert.rejects(pending, (e) => e.code === "aborted");
    control.abort();
    await rejected;
    const reopened = await openTekscanMovieFile(options(path));
    assert.equal((await reopened.read()).frame.number, 1);
    assert.deepEqual(await reopened.close(), {
      forced: false,
      workerExited: true,
    });
  }));
