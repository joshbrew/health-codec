import test from "node:test";
import assert from "node:assert/strict";
import {
  createHealthService,
  startHealthDemoWorker,
} from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { decodeHealthWire } from "health-codec/rpc/wire";
const auth = { token: "synthetic", transport: "test" },
  grant = { subject: "owner", targetUserId: "owner", deviceIds: ["sensor"] };
const fixture = (params = {}) => {
  const u = new URL("./server-cleanup-fixture.mjs", import.meta.url);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  return u;
};
async function request(s, id, command) {
  const r = await s.request(auth, id, command),
    wire = decodeHealthWire(r.bytes);
  assert.equal(wire.ok, true);
  return { sessionId: r.sessionId, value: wire.value };
}
test("configured cleanup budget awaits completion and reports a confirmed service close", async () => {
  const s = createHealthService({
    moduleUrl: fixture({ delay: 100 }),
    authorize: () => grant,
    cleanupTimeoutMs: 1000,
  });
  const a = await request(s, undefined, { operation: "list" });
  await request(s, a.sessionId, { operation: "start", deviceId: "sensor" });
  assert.deepEqual(await s.close(), { forced: false });
});
test("adapter forced receipt prevents whole-service cleanup from being falsely confirmed", async () => {
  const s = createHealthService({
    moduleUrl: fixture({ forced: true }),
    authorize: () => grant,
    cleanupTimeoutMs: 1000,
  });
  const a = await request(s, undefined, { operation: "list" });
  await request(s, a.sessionId, { operation: "start", deviceId: "sensor" });
  assert.deepEqual(await s.close(), { forced: true });
});

test("unclosed native port prevents confirmation even without the optional forced flag", async () => {
  const s = createHealthService({
    moduleUrl: fixture({ portClosed: false }),
    authorize: () => grant,
    cleanupTimeoutMs: 1000,
  });
  const a = await request(s, undefined, { operation: "list" });
  await request(s, a.sessionId, { operation: "start", deviceId: "sensor" });
  assert.deepEqual(await s.close(), { forced: true });
});
test("failed explicit disconnect terminates its session and preserves the physical resource quarantine", async () => {
  const s = createHealthService({
    moduleUrl: fixture({ forced: true }),
    authorize: () => grant,
    cleanupTimeoutMs: 1000,
    resourceKeys: { sensor: "one-resource" },
  });
  try {
    const a = await request(s, undefined, { operation: "list" }),
      b = await request(s, undefined, { operation: "list" });
    await request(s, a.sessionId, { operation: "start", deviceId: "sensor" });
    await assert.rejects(
      s.request(auth, a.sessionId, {
        operation: "disconnect",
        deviceId: "sensor",
      }),
      { code: "source" },
    );
    await assert.rejects(
      s.request(auth, b.sessionId, { operation: "start", deviceId: "sensor" }),
      { code: "busy" },
    );
    await assert.rejects(
      s.request(auth, a.sessionId, { operation: "start", deviceId: "sensor" }),
      { code: "session" },
    );
  } finally {
    assert.deepEqual(await s.close(), { forced: true });
  }
});
test("cleanup deadline terminates a slow worker and outer worker reports forced adapter cleanup", async () => {
  const s = createHealthService({
    moduleUrl: fixture({ delay: 1000 }),
    authorize: () => grant,
    cleanupTimeoutMs: 100,
  });
  const a = await request(s, undefined, { operation: "list" });
  await request(s, a.sessionId, { operation: "start", deviceId: "sensor" });
  const before = performance.now();
  assert.deepEqual(await s.close(), { forced: true });
  assert.ok(performance.now() - before < 800);
  const host = await startHealthDemoWorker({
      moduleUrl: fixture({ forced: true }),
      ownerId: "owner",
      deviceIds: ["sensor"],
      allowedOrigins: [],
      sockets: false,
      cleanupTimeoutMs: 1000,
    }),
    client = await connectHealthServer(host.url, { token: host.token });
  try {
    await client.start("sensor", {});
    assert.deepEqual(await host.close(), { forced: true });
  } finally {
    await host.close();
  }
});
test("invalid cleanup budget fails before creating a host worker", async () => {
  assert.throws(
    () =>
      createHealthService({
        moduleUrl: fixture(),
        authorize: () => grant,
        cleanupTimeoutMs: 0,
      }),
    TypeError,
  );
  await assert.rejects(
    startHealthDemoWorker({
      moduleUrl: fixture(),
      deviceIds: ["sensor"],
      cleanupTimeoutMs: 60001,
    }),
    TypeError,
  );
});
