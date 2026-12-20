import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createBertec, bertecDevice } from "../src/bertec.mjs";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
import { verifyBertec } from "./bertec-proof.mjs";
import { closeOwnedNativeSessions } from "../src/native/lifecycle.mjs";
const source = {
    targetUserId: "fixture-owner",
    connectionId: "force-session",
    deviceId: "selected-plates",
    transport: "native",
  },
  code = (c) => (e) => e.code === c;
const options = (extra = {}) => ({
  profile: "bertec-2.57-le-pack8",
  source,
  serialNumbers: ["FIX-A", "FIX-B"],
  pythonExecutable: pythonPath,
  libraryPath: join(process.cwd(), "normal.dll"),
  bridgePath: fileURLToPath(new URL("./bertec_fixture.py", import.meta.url)),
  timeoutMs: 2000,
  discoveryTimeoutMs: 1000,
  closeTimeoutMs: 1000,
  ...extra,
});
test("real isolated stdlib Python/ctypes flow preserves all native frames,clocks and explicit stop receipt", async () => {
  const c = createBertec(options());
  await c.ready;
  try {
    const m = c.metadata();
    assert.equal(m.devices.length, 2);
    assert.equal(m.settings.autozeroEnabled, 0);
    assert.equal(m.memorySnapshot, "defined-fields-zero-padding");
    assert.equal(m.devices[0].raw[82], 0);
    assert.equal(m.devices[0].raw[615], 0);
    const r = await c.read();
    assert.equal(r.packet.rows, 3);
    assert.ok(r.packet.raw.subarray(4, 8).every((n) => n === 0));
    assert.ok(r.packet.raw.subarray(36, 144).every((n) => n === 0));
    assert.equal(r.packet.devices[0].timestamps[0], 0xffffffffffffffffn);
    assert.ok(Object.is(r.packet.devices[0].channels[0].values[0], -0));
    assert.equal(
      new DataView(r.packet.raw.buffer).getUint32(16, true),
      0x7fc01234,
    );
  } finally {
    const close = await settle(c);
    assert.equal(close.processExited, true);
    assert.equal(close.streamStopped, true);
    assert.equal(close.acquisitionStopped, true);
    assert.equal(close.handleClosed, true);
    assert.equal(close.forced, false);
  }
});
test("native command outputs preserve UInt64 values and checked device-index signatures", async () => {
  const c = createBertec(options());
  await c.ready;
  try {
    assert.equal(
      await c.command("lastBufferedFrameCounter", {}),
      0xffffffffffffffffn,
    );
    assert.deepEqual(await c.command("effectiveDataRate", {}), {
      hz: 1000,
      updatedWhen: 0xffffffffffffffffn,
    });
    assert.deepEqual(await c.command("deviceDataRate", { deviceIndex: 1 }), {
      hz: 1000,
      updatedWhen: 0xffffffffffffffffn,
    });
    assert.deepEqual(await c.command("zeroNow", {}), { nativeStatus: 0 });
    await assert.rejects(
      c.command("deviceDataRate", { deviceIndex: 2 }),
      code("input"),
    );
    assert.equal(c.closed, false);
  } finally {
    await settle(c);
  }
});
test("same pinned physical serial cannot be opened twice", async () => {
  const a = createBertec(options());
  await a.ready;
  try {
    assert.throws(() => createBertec(options()), code("ownership"));
  } finally {
    await settle(a);
  }
});
test("unknown native ABI version fails before starting acquisition", async () => {
  const c = createBertec(
    options({ libraryPath: join(process.cwd(), "wrong-version.dll") }),
  );
  await assert.rejects(c.ready, code("backend-version"));
  await settle(c);
});
test("unexpected device serial set fails readiness and cleans up", async () => {
  const c = createBertec(options({ serialNumbers: ["not-selected"] }));
  await assert.rejects(c.ready, code("ownership"));
  await settle(c);
});
test("native buffer overflow remains a typed status and closes the session", async () => {
  const c = createBertec(
    options({ libraryPath: join(process.cwd(), "overflow.dll") }),
  );
  await c.ready;
  await assert.rejects(
    c.read(),
    (e) => e.code === "device" && e.nativeStatus === -4,
  );
  await settle(c);
  assert.equal(c.closed, true);
});
test("hung native call is isolated and killed within the parent deadline", async () => {
  const c = createBertec(
    options({
      libraryPath: join(process.cwd(), "hang.dll"),
      timeoutMs: 500,
      discoveryTimeoutMs: 300,
      closeTimeoutMs: 80,
    }),
  );
  await c.ready;
  await assert.rejects(c.read(), code("deadline"));
  const report = await settle(c);
  assert.equal(report.forced, true);
  assert.equal(report.streamStopped, false);
});
test("common force and torque run through the same isolated device workflow", async () => {
  const d = createHealthApi({
    d: bertecDevice(
      {
        force: [{ serial: "FIX-A", channel: 2, unit: "N" }],
        torque: [{ serial: "FIX-B", channel: 3, unit: "N*m" }],
        profile: true,
      },
      options(),
    ),
  }).device("d");
  await d.start({ source: { targetUserId: "spoof" } });
  try {
    const f = await d.getForce();
    assert.equal(f.status, "ok");
    assert.equal(f.raw.source.targetUserId, "fixture-owner");
    assert.equal(f.data.force.channels[0].timestamps[0], 0xffffffffffffffffn);
    assert.equal((await d.getTorque()).data.torque.channels[0].values[0], 203);
    assert.equal((await d.getProfile()).data.profile.libraryVersion, 0x257);
  } finally {
    await d.disconnect();
  }
});
test("pre-abort and invalid relative backend paths are rejected before spawning", () => {
  const signal = new AbortController();
  signal.abort();
  assert.throws(
    () => createBertec(options({ signal: signal.signal })),
    code("aborted"),
  );
  assert.throws(
    () => createBertec(options({ libraryPath: "relative.dll" })),
    code("input"),
  );
});
test("missing vendor library is an explicit gate with no download", async () => {
  const input = options({
    bridgePath: undefined,
    libraryPath: join(process.cwd(), "not-installed.dll"),
  });
  const c = createBertec(input);
  await assert.rejects(c.ready, (e) =>
    ["backend-missing", "backend-version"].includes(e.code),
  );
  await settle(c);
});
test("automatic zeroing is an explicit startup choice with readback", async () => {
  const c = createBertec(options({ autoZero: true }));
  await c.ready;
  assert.equal(c.metadata().settings.autozeroEnabled, 1);
  await settle(c);
});
test("existing worker native cleanup registry closes the owned child", async () => {
  const c = createBertec(options());
  await c.ready;
  await closeOwnedNativeSessions();
  assert.equal(c.closed, true);
  assert.equal(c.stats().processExited, true);
});
test("typed force/torque and exact clocks survive acquisition-worker authorized HTTP", async () => {
  const proof = await verifyBertec(pythonPath);
  assert.equal(proof.pythonCtypesBoundary, true);
  assert.equal(proof.optionalBackends, 0);
});

async function settle(c) {
  const r = await c.close();
  for (let i = 0; i < 50 && !c.stats().processExited; i++)
    await new Promise((resolve) => setTimeout(resolve, 10));
  return r;
}
