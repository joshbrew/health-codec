import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatom,
  encodeViatomOxy2Auth,
  ViatomError,
  viatomDevice,
} from "../dist/local/viatom.js";
import { reply, fixture, recording } from "./fixtures/viatom.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { authFixture } from "./fixtures/viatom-auth.mjs";
import { createHealthApi } from "../dist/api/index.js";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("native auth token is bounded,independent and rejects lossy prefix/time encodings", () => {
  const a = encodeViatomOxy2Auth(1700000000),
    b = encodeViatomOxy2Auth(1700000000);
  assert.equal(a.length, 16);
  a.fill(0);
  assert.notDeepEqual(a, b);
  for (const t of [-1, 1.5, 2 ** 32, NaN, Infinity])
    assert.throws(() => encodeViatomOxy2Auth(t), code("input"));
  for (const p of ["", "000", "00000", "a\0bc", "é123"])
    assert.throws(() => encodeViatomOxy2Auth(1, p), code("input"));
});
for (const branch of ["2D010001", "2D010002"])
  test(
    branch +
      " native setup sequences identity,quiet auth,10/00,config and explicit file reset",
    async () => {
      const f = authFixture({ branch }),
        c = createViatom(f.options);
      await c.ready;
      assert.deepEqual(
        f.fileState.commands.map((c) => c.command),
        [225, 255, 16, 0, 244],
      );
      assert.deepEqual(
        f.fileState.commands.map((c) => c.sequence),
        [0, 0, 0, 1, 2],
      );
      assert.deepEqual([...f.fileState.commands[2].payload], [0]);
      assert.equal(f.fileState.commands[1].payload.length, 16);
      const m = c.metadata();
      assert.equal(m.mode, "file-sync-plaintext");
      assert.equal(m.preparation.auth, "no-reply-observed");
      assert.equal(m.preparation.branch, branch);
      assert.equal(m.preparation.configuration.brightness, 7);
      m.preparation.configuration.raw.fill(0);
      m.preparation.transport.attMtu = 23;
      assert.equal(c.metadata().preparation.configuration.brightness, 7);
      assert.equal(c.metadata().preparation.transport.attMtu, 517);
      assert.equal(JSON.stringify(c.metadata()).includes("token"), false);
      const files = await c.listFiles();
      assert.equal(files.files[0].name, nativeName);
      assert.deepEqual((await c.readFile(nativeName)).bytes, recording("oxy2"));
      assert.equal((await c.close()).autoRtSwitch, "zero-acknowledged");
      assert.equal(f.state.closeCalls, 1);
    },
  );
test("native preparation is opt-in;ordinary live setup never sends FF/10/config/reset", async () => {
  const f = fixture(),
    c = createViatom(f.options);
  await c.ready;
  assert.equal(c.metadata().preparation, undefined);
  assert.equal(c.metadata().mode, "read-only-plaintext");
  assert.ok(f.calls.every((c) => c[1] === 225));
  assert.equal((await c.close()).autoRtSwitch, "not-written");
});
test("remote file reset is explicit and no clock,alarm or undocumented command is sent", async () => {
  const f = authFixture({ clear: false }),
    c = createViatom(f.options);
  await c.ready;
  assert.deepEqual(
    f.fileState.commands.map((c) => c.command),
    [225, 255, 16, 0],
  );
  assert.equal(c.metadata().preparation.fileReadReset, undefined);
  const close = await c.close();
  assert.equal(close.fileReadClosed, null);
  assert.equal(close.nativeAcquisitionStopped, false);
});
test("invalid profile/transport/prefix/quiet arguments reject before opening a link", () => {
  const f = authFixture(),
    a = f.options.fileAccess;
  for (const patch of [
    { expectedBranch: "2D010003" },
    { autoRtSwitch: 1 },
    { quietMs: 0 },
    { quietMs: 5001 },
    { unixSeconds: -1 },
    { serialPrefix: "longer" },
    { clearFileReadState: "yes" },
    { transport: { ...a.transport, deviceId: "other" } },
    { transport: { ...a.transport, attMtu: 23 } },
    { transport: { ...a.transport, notificationMode: "indication" } },
  ])
    assert.throws(
      () => createViatom({ ...f.options, fileAccess: { ...a, ...patch } }),
      code("input"),
    );
  assert.equal(f.calls.length, 0);
});
test("firmware and serial readback mismatches stop before sending any handshake", async () => {
  for (const patch of [
    { expectedSerial: "other" },
    {
      fileAccess: {
        ...authFixture().options.fileAccess,
        expectedBranch: "2D010001",
      },
    },
  ]) {
    const f = authFixture(),
      c = createViatom({ ...f.options, ...patch });
    await assert.rejects(c.ready, code("ownership"));
    assert.deepEqual(
      f.fileState.commands.map((c) => c.command),
      [225],
    );
    await c.close();
    assert.equal(f.state.closeCalls, 1);
  }
});
test("unexpected FF replies fail closed and never guess plaintext or expose key payloads", async () => {
  for (const payload of [
    new Uint8Array(),
    new Uint8Array(16),
    new Uint8Array(20),
    new Uint8Array(48),
  ]) {
    const f = authFixture({ authReply: payload }),
      c = createViatom(f.options);
    await assert.rejects(
      c.ready,
      (e) =>
        e.code === "access-required" && e.message === "Viatom access-required",
    );
    assert.deepEqual(
      f.fileState.commands.map((c) => c.command),
      [225, 255],
    );
    const close = await c.close();
    assert.equal(close.autoRtSwitch, "not-written");
  }
});
test("partial replies during the no-reply window are not discarded or accepted", async () => {
  const f = authFixture(),
    original = f.link.write;
  let sent = false;
  f.link.write = async (b) => {
    await original(b);
    if (f.fileState.commands.some((c) => c.command === 255) && !sent) {
      sent = true;
      f.state.notifications(Uint8Array.of(165, 255, 0));
    }
  };
  const c = createViatom(f.options);
  await assert.rejects(c.ready, code("format"));
  assert.deepEqual(
    f.fileState.commands.map((c) => c.command),
    [225, 255],
  );
  await c.close();
});
test("late FF replies remain fatal after the quiet window rather than contaminating later data", async () => {
  const f = authFixture(),
    c = createViatom(f.options);
  await c.ready;
  f.state.notifications(reply("oxy2", 255, 0, new Uint8Array(20)));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.closed, true);
  await assert.rejects(c.read(), code("closed"));
  await c.close();
});
test("abort during quiet observation promptly closes owned transport and clears timers", async () => {
  const f = authFixture({ quietMs: 5000 }),
    signal = new AbortController(),
    c = createViatom({ ...f.options, signal: signal.signal });
  while (!f.fileState.commands.some((c) => c.command === 255))
    await new Promise((r) => setTimeout(r, 1));
  signal.abort();
  await assert.rejects(c.ready, code("aborted"));
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(close.autoRtSwitch, "not-written");
  assert.equal(f.state.closeCalls, 1);
});
test("failed switch/config/reset stages never open files and retain explicit cleanup uncertainty", async () => {
  for (const [options, state] of [
    [{ autoStatus: 242 }, "possibly-zero"],
    [{ resetStatus: 224 }, "zero-acknowledged"],
    [{ configuration: Uint8Array.of(0) }, "zero-acknowledged"],
  ]) {
    const f = authFixture(options),
      c = createViatom(f.options);
    await assert.rejects(c.ready);
    const close = await c.close();
    assert.equal(close.autoRtSwitch, state);
    assert.equal(f.fileState.opened, 0);
    if (options.resetStatus) assert.equal(close.fileReadClosed, false);
  }
});
test("common start runs native setup once and snapshots nested device/transport configuration", async () => {
  const f = authFixture(),
    factory = viatomDevice({ profile: true, heartRate: true }, f.options);
  assert.equal(f.calls.length, 0);
  f.options.fileAccess.transport.deviceId = "other";
  f.options.fileAccess.transport.attMtu = 23;
  f.options.fileAccess.expectedBranch = "other";
  const d = createHealthApi({ d: factory }).device("d");
  await d.start({});
  try {
    const p = await d.getProfile();
    assert.equal(p.data.profile.preparation.transport.deviceId, "selected");
    assert.equal(p.data.profile.preparation.transport.attMtu, 517);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65);
    assert.equal(
      f.fileState.commands.filter((c) => c.command === 255).length,
      1,
    );
  } finally {
    await d.disconnect();
  }
  assert.equal(d.api.lastCloseResult.autoRtSwitch, "zero-acknowledged");
});
test("transport readback is awaited after identity and validated before any auth command", async () => {
  const f = authFixture();
  let calls = 0;
  const c = createViatom({
    ...f.options,
    fileAccess: {
      ...f.options.fileAccess,
      transport: async (context) => {
        calls++;
        assert.equal(context.deviceId, "selected");
        assert.equal(context.signal.aborted, false);
        assert.deepEqual(
          f.fileState.commands.map((c) => c.command),
          [225],
        );
        await new Promise((r) => setTimeout(r, 1));
        return {
          deviceId: context.deviceId,
          attMtu: 247,
          notificationMode: "notification",
        };
      },
    },
  });
  await c.ready;
  assert.equal(c.metadata().preparation.transport.attMtu, 247);
  assert.equal(calls, 1);
  await c.close();
  for (const value of [
    null,
    { deviceId: "other", attMtu: 517, notificationMode: "notification" },
    { deviceId: "selected", attMtu: 23, notificationMode: "notification" },
  ]) {
    const f = authFixture(),
      c = createViatom({
        ...f.options,
        fileAccess: { ...f.options.fileAccess, transport: async () => value },
      });
    await assert.rejects(c.ready, code("input"));
    assert.deepEqual(
      f.fileState.commands.map((c) => c.command),
      [225],
    );
    await c.close();
  }
  const failed = authFixture(),
    bad = createViatom({
      ...failed.options,
      fileAccess: {
        ...failed.options.fileAccess,
        transport: async () => {
          throw Error("private native device diagnostics");
        },
      },
    });
  await assert.rejects(
    bad.ready,
    (e) => e.code === "transport" && e.message === "Viatom transport",
  );
  assert.deepEqual(
    failed.fileState.commands.map((c) => c.command),
    [225],
  );
  await bad.close();
});
