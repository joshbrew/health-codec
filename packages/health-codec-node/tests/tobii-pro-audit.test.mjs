import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTobiiPro } from "health-codec-node/tobii-pro";
import { pythonPath } from "./plux-test-runtime.mjs";
const options = (mode, more = {}) => ({
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./tobii_pro_fixture.py", import.meta.url)),
  source: {
    transport: "native",
    targetUserId: "owner",
    deviceId: "eyes",
    connectionId: mode,
  },
  serial: "AUDIT-" + mode,
  address: "tet-tcp://fixture/" + mode,
  timeoutMs: 2000,
  closeTimeoutMs: 1000,
  ...more,
});
test("real bridge and synthetic SDK use the pinned public module/device/subscription surface,without executing vendor code", () => {
  const r = JSON.parse(
    execFileSync(
      pythonPath,
      ["-B", fileURLToPath(new URL("./tobii_pro_surface.py", import.meta.url))],
      { encoding: "utf8", windowsHide: true },
    ),
  );
  assert.equal(r.vendorCodeExecuted, false);
  assert.equal(r.subscriptions, 18);
  assert.equal(r.coveredDeviceMethods.length, 15);
  assert(r.usedModuleSymbols.includes("__version__"));
  assert(!r.usedModuleSymbols.includes("get_sdk_version"));
});
test("threaded callback producer and demand reader preserve ordering/source,then unsubscribe and release receive memory", async () => {
  const c = createTobiiPro(options("threaded"));
  await c.ready;
  let rows = 0,
    last = -1;
  try {
    for (let i = 0; i < 50 && rows < 20; i++) {
      const b = await c.read("gaze");
      if (b) {
        assert.equal(b.source.targetUserId, "owner");
        assert(b.records[0].sequence > last);
        last = b.records.at(-1).sequence;
        rows += b.records.length;
      }
      await new Promise((r) => setTimeout(r, 2));
    }
    assert(rows >= 20);
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.subscriptionsStopped, true);
    assert.equal(c.stats().receiveBufferBytes, 0);
  }
});
test("a stalled consumer fails closed on threaded callback overflow instead of silently dropping data", async () => {
  const c = createTobiiPro(
    options("threaded-overflow", { maxBufferedRecords: 64 }),
  );
  try {
    await c.ready;
    await new Promise((r) => setTimeout(r, 200));
    await assert.rejects(c.read("gaze"), (e) => e.code === "capacity");
    assert(c.closed);
  } finally {
    await c.close();
    assert.equal(c.stats().receiveBufferBytes, 0);
  }
});
test("monocular calibration requires both documented SDK screen and monocular capabilities", async () => {
  const c = createTobiiPro(
    options("mono-no-screen", { controls: ["calibration"] }),
  );
  await c.ready;
  try {
    await assert.rejects(
      c.calibration.enter("monocular"),
      (e) => e.code === "unsupported",
    );
  } finally {
    await c.close();
  }
});
