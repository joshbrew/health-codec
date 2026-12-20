import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { mkdtemp, readFile, writeFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import {
  createOrbbec,
  orbbecDevice,
  inspectOrbbec,
} from "health-codec-node/orbbec";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const runtime = {
  sdk: "v2",
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./orbbec_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
};
const source = {
  targetUserId: "owner",
  deviceId: "camera",
  connectionId: "controls",
  transport: "native",
};
const streams = [
  {
    sensorIndex: 0,
    stream: "depth",
    format: "Y16",
    width: 2,
    height: 2,
    fps: 30,
  },
];
const options = (mode, extra = {}) => ({
  ...runtime,
  source,
  streams,
  serial: "FIX-" + mode,
  ...extra,
});
const code = (c) => (e) => e.code === c;
test("scalar property pages retain native types/permissions;bool cur,float NaN and typed readback preserve actual SDK values", async () => {
  const c = createOrbbec(
    options("properties", {
      writableProperties: [
        { propertyId: 10, kind: "bool" },
        { propertyId: 11, kind: "int" },
        { propertyId: 12, kind: "float" },
        { propertyId: 13, kind: "int" },
      ],
    }),
  );
  try {
    await c.ready;
    const p = await c.listProperties({ offset: 3, limit: 2 });
    assert.equal(p.total, 5);
    assert.equal(p.properties[1].kind, null);
    assert.equal((await c.getDeviceState()).state, 9223372036854775809n);
    const b = await c.getProperty({ propertyId: 10 });
    assert.deepEqual(b.range, {
      current: false,
      min: false,
      max: true,
      step: true,
      default: false,
    });
    assert.equal(
      (await c.setProperty({ propertyId: 10, kind: "bool", value: true }))
        .value,
      true,
    );
    assert.ok(Number.isNaN((await c.getProperty({ propertyId: 12 })).value));
    assert.equal(
      (await c.setProperty({ propertyId: 12, kind: "float", value: 1.23 }))
        .value,
      1.2,
    );
    assert.ok(
      Object.is(
        (await c.setProperty({ propertyId: 12, kind: "float", value: -0 }))
          .value,
        -0,
      ),
    );
    await assert.rejects(
      c.setProperty({ propertyId: 11, kind: "int", value: 101 }),
      code("input"),
    );
    await assert.rejects(
      c.setProperty({ propertyId: 13, kind: "int", value: 1 }),
      code("unsupported"),
    );
    await assert.rejects(
      c.getProperty({ propertyId: 14 }),
      code("unsupported"),
    );
    await assert.rejects(
      c.getProperty({ propertyId: 999 }),
      code("unsupported"),
    );
    assert.equal(c.closed, false);
  } finally {
    assert.equal((await c.close()).forced, false);
  }
});
test("ungranted writes/accessor inputs do not mutate acquisition;uncertain native write failure closes once", async () => {
  const c = createOrbbec(options("ungranted"));
  await c.ready;
  await assert.rejects(
    c.setProperty({ propertyId: 10, kind: "bool", value: true }),
    code("ownership"),
  );
  let called = false;
  const input = { propertyId: 11, kind: "int" };
  Object.defineProperty(input, "value", {
    enumerable: true,
    get() {
      called = true;
      return 10;
    },
  });
  await assert.rejects(c.setProperty(input), code("input"));
  assert.equal(called, false);
  assert.equal(c.closed, false);
  await c.close();
  const d = createOrbbec(
    options("write-fail", {
      writableProperties: [{ propertyId: 11, kind: "int" }],
    }),
  );
  await d.ready;
  await assert.rejects(
    d.setProperty({ propertyId: 11, kind: "int", value: 10 }),
    code("device"),
  );
  assert.equal(d.closed, true);
  assert.equal((await d.close()).processExited, true);
});
test("direct network uses exact endpoint/exclusive SDK access without enumeration and verifies opened identity", async () => {
  const network = { address: "127.0.0.1", port: 8090 };
  const c = createOrbbec(options("network", { network }));
  await c.ready;
  assert.equal((await c.read()).records[1].stream, "depth");
  assert.equal((await c.close()).forced, false);
  const page = await inspectOrbbec({
    ...runtime,
    serial: "FIX-network-page",
    network,
    limit: 1,
  });
  assert.equal(page.acquisition, "live");
  assert.equal(page.profiles.length, 1);
  const d = createOrbbec(options("wrong-network", { network }));
  await assert.rejects(d.ready, code("ownership"));
  await d.close();
});
test("recording finalizes after native destructor/clean exit,preserves common provenance and atomically publishes hashed ROS1 file", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hc-orbbec-record-"));
  try {
    const d = createHealthApi({
      camera: orbbecDevice(
        options("record", {
          recording: { directory, fileName: "session.bag" },
        }),
      ),
    }).device("camera");
    await d.start({});
    const c = d.api.connection();
    assert.equal((await d.getProfile()).data.profile.acquisition, "recording");
    assert.equal((await c.recordingPause()).paused, true);
    assert.equal((await c.recordingResume()).paused, false);
    assert.equal((await d.getImaging()).status, "ok");
    await assert.rejects(readFile(join(directory, "session.bag")), {
      code: "ENOENT",
    });
    await d.disconnect();
    const r = d.api.lastCloseResult;
    assert.equal(r.forced, false);
    assert.equal(r.recording.status, "published");
    const raw = await readFile(r.recording.path);
    assert.ok(raw.toString().endsWith("finalized after native stop"));
    assert.equal(
      r.recording.sha256,
      createHash("sha256").update(raw).digest("hex"),
    );
    assert.equal(r.recording.bytes, raw.length);
    assert.deepEqual(await readdir(directory), ["session.bag"]);
    assert.throws(
      () =>
        createOrbbec(
          options("record", {
            recording: { directory, fileName: "session.bag" },
          }),
        ),
      code("ownership"),
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
test("native error-renamed file,size cap,destination race and failed stop retain recovery directory without publishing partial data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hc-orbbec-recovery-"));
  try {
    for (const [mode, extra, reason] of [
      ["record-error", {}, "format"],
      ["small", { maxBytes: 1 }, "capacity"],
      ["race", {}, "ownership"],
      ["stop-fail", {}, "unclean-close"],
    ]) {
      const fileName = mode + ".bag",
        c = createOrbbec(
          options(mode, { recording: { directory, fileName, ...extra } }),
        );
      await c.ready;
      if (mode === "race")
        await writeFile(join(directory, fileName), "host data");
      const first = c.close();
      assert.equal(first, c.close());
      const r = await first;
      assert.equal(r.forced, true);
      assert.equal(r.recording.status, "unpublished");
      assert.equal(r.recording.reason, reason);
      assert.ok((await readdir(r.recording.stagingDirectory)).length > 0);
      if (mode === "race")
        assert.equal(
          await readFile(join(directory, fileName), "utf8"),
          "host data",
        );
      else
        await assert.rejects(readFile(join(directory, fileName)), {
          code: "ENOENT",
        });
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
test("playback starts paused,initial millisecond seek precedes sensor start,raw status events/uint64 times and finite inspection survive", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hc-orbbec-playback-")),
    path = join(directory, "session.bag");
  await writeFile(path, "fake SDK recording");
  try {
    const c = createOrbbec(
      options("playback", { playback: { path, startMs: 1234, rate: 0.5 } }),
    );
    assert.throws(
      () => createOrbbec(options("second", { playback: { path } })),
      code("ownership"),
    );
    await c.ready;
    assert.equal(c.metadata().acquisition, "playback");
    const before = await c.read();
    assert.ok(
      before === null ||
        before.records.every(
          (r) => r.kind === "state" || r.kind === "playback",
        ),
    );
    assert.equal((await c.playbackStatus()).positionMs, 1234);
    assert.equal((await c.playbackStatus()).durationMs, 9223372036854775828n);
    const active = await c.playbackResume();
    assert.equal(active.positionMs, 9223372036854775818n);
    const b = await c.read();
    assert.ok(b.records.some((r) => r.kind === "playback"));
    assert.ok(b.records.some((r) => r.stream === "depth"));
    await c.playbackPause();
    await c.playbackSetRate(2);
    await assert.rejects(c.playbackSetRate(0), code("input"));
    assert.equal((await c.close()).forced, false);
    const failed = createOrbbec(
      options("seek-fail", { playback: { path, startMs: 1234 } }),
    );
    await assert.rejects(failed.ready, code("device"));
    await failed.close();
    const p = await inspectOrbbec({
      ...runtime,
      serial: "FIX-playback-inspect",
      playback: { path },
      limit: 1,
    });
    assert.equal(p.acquisition, "playback");
    assert.equal(p.close.forced, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
test("inert setup rejects incompatible modes,untrusted shapes,non-IPv4 endpoints and invalid rates before native actions", () => {
  const path = join(tmpdir(), "missing-orbbec.bag");
  assert.ok(orbbecDevice(options("inert", { playback: { path } })));
  for (const extra of [
    { playback: { path }, network: { address: "127.0.0.1", port: 1 } },
    {
      playback: { path },
      writableProperties: [{ propertyId: 10, kind: "bool" }],
    },
    {
      playback: { path },
      recording: { directory: tmpdir(), fileName: "x.bag" },
    },
    { playback: { path }, configPath: path },
    { playback: { path, rate: 0 } },
    { playback: { path, startMs: Infinity } },
    { network: { address: "example.com", port: 1 } },
    { recording: { directory: tmpdir(), fileName: "../escape.bag" } },
    {
      writableProperties: [
        { propertyId: 10, kind: "bool" },
        { propertyId: 10, kind: "int" },
      ],
    },
  ])
    assert.throws(() => createOrbbec(options("invalid", extra)), code("input"));
});
