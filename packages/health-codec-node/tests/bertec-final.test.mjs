import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createBertec } from "../src/bertec.mjs";
import { closeOwnedNativeSessions } from "../src/native/lifecycle.mjs";
import { pythonPath } from "./plux-test-runtime.mjs";
const options = (extra = {}) => ({
  profile: "bertec-2.57-le-pack8",
  source: {
    targetUserId: "final-owner",
    connectionId: "final",
    deviceId: "plates",
    transport: "native",
  },
  serialNumbers: ["FIX-A", "FIX-B"],
  pythonExecutable: pythonPath,
  libraryPath: join(process.cwd(), "normal.dll"),
  bridgePath: fileURLToPath(new URL("./bertec_fixture.py", import.meta.url)),
  timeoutMs: 2000,
  discoveryTimeoutMs: 1000,
  closeTimeoutMs: 80,
  ...extra,
});
async function reopen() {
  const c = createBertec(options());
  await c.ready;
  await c.close();
}
test("failed process launch cannot release a replacement owner on a later close event", async () => {
  const failed = createBertec(
    options({
      pythonExecutable: join(process.cwd(), "missing-bertec-python.exe"),
    }),
  );
  await assert.rejects(failed.ready, (e) => e.code === "backend-missing");
  await failed.close();
  const current = createBertec(options());
  try {
    await current.ready;
    assert.throws(
      () => createBertec(options()),
      (e) => e.code === "ownership",
    );
  } finally {
    await current.close();
  }
});
test("registry cleanup during pending native setup waits for actual exit and serial release", async () => {
  const c = createBertec(
    options({
      libraryPath: join(process.cwd(), "start-hang.dll"),
      streamControl: { syncPinMode: 6 },
    }),
  );
  const rejected = assert.rejects(c.ready, (e) => e.code === "closed");
  await assert.rejects(
    closeOwnedNativeSessions(),
    /Native cleanup unconfirmed/,
  );
  await rejected;
  assert.equal(c.stats().processExited, true);
  assert.equal(c.stats().receiveBufferBytes, 0);
  await reopen();
});
test("abort during a native read waits for forced exit and permits immediate reopen", async () => {
  const controller = new AbortController();
  const c = createBertec(
    options({
      libraryPath: join(process.cwd(), "hang.dll"),
      signal: controller.signal,
    }),
  );
  try {
    await c.ready;
    const rejected = assert.rejects(c.read(), (e) => e.code === "aborted");
    await new Promise((r) => setTimeout(r, 20));
    controller.abort();
    await rejected;
    const receipt = await c.close();
    assert.equal(receipt.processExited, true);
    assert.equal(receipt.forced, true);
    assert.equal(c.stats().receiveBufferBytes, 0);
  } finally {
    await c.close();
  }
  await reopen();
});
test("one pending native read rejects overlap and close settles the admitted reader before actual exit", async () => {
  const c = createBertec(
    options({ libraryPath: join(process.cwd(), "hang.dll") }),
  );
  await c.ready;
  const rejected = assert.rejects(c.read(), (e) => e.code === "closed");
  await new Promise((r) => setTimeout(r, 20));
  await assert.rejects(c.command("settings", {}), (e) => e.code === "busy");
  const receipt = await c.close();
  await rejected;
  assert.equal(receipt.processExited, true);
  assert.equal(receipt.forced, true);
  assert.equal(c.stats().pending, false);
  await reopen();
});
