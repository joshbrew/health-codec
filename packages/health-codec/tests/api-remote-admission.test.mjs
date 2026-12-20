import test from "node:test";
import assert from "node:assert/strict";
import { healthHttpTransport } from "../dist/api/remote.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const tick = () => new Promise((r) => setImmediate(r));
const listing = (reservedCommands) => ({
  subject: "owner",
  targetUserId: "owner",
  devices: [
    {
      source: { handleId: "hands" },
      capabilities: { commands: ["stop", "output"], reservedCommands },
    },
  ],
});
function fixture(t, reservedCommands = ["stop"]) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (_url, o) => {
    const command = decodeHealthWire(o.body);
    calls.push(command);
    if (command.operation === "read")
      return new Promise((_resolve, reject) => {
        const fail = () => reject(Error("aborted"));
        o.signal.addEventListener("abort", fail, { once: true });
        if (o.signal.aborted) fail();
      });
    const value =
      command.operation === "list"
        ? listing(reservedCommands)
        : { stopped: true };
    return new Response(encodeHealthWire({ ok: true, value }), {
      headers: { "Health-Codec-Session": "session" },
    });
  });
  return {
    calls,
    transport: healthHttpTransport("http://127.0.0.1:12345/health-codec", {
      token: "test",
    }),
  };
}
test("HTTP admits an advertised stop and terminal close while four ordinary requests wait", async (t) => {
  const { transport, calls } = fixture(t);
  await transport.request({ operation: "list" });
  const reads = Array.from({ length: 4 }, () =>
    transport.request({ operation: "read", deviceId: "hands" }).catch((e) => e),
  );
  await tick();
  await assert.rejects(
    transport.request({
      operation: "command",
      deviceId: "hands",
      command: "output",
      reserved: true,
    }),
    { code: "busy" },
  );
  assert.deepEqual(
    await transport.request({
      operation: "command",
      deviceId: "hands",
      command: "stop",
    }),
    { stopped: true },
  );
  const closing = transport.close();
  assert.equal(transport.close(), closing);
  await closing;
  for (const r of await Promise.all(reads)) assert.equal(r.code, "closed");
  assert.equal(calls.filter((c) => c.operation === "close").length, 1);
  await assert.rejects(transport.request({ operation: "read" }), {
    code: "closed",
  });
});
test("HTTP does not reserve a stop name absent from the authenticated listing", async (t) => {
  const { transport } = fixture(t, []);
  await transport.request({ operation: "list" });
  const reads = Array.from({ length: 4 }, () =>
    transport.request({ operation: "read" }).catch((e) => e),
  );
  await tick();
  await assert.rejects(
    transport.request({
      operation: "command",
      deviceId: "hands",
      command: "stop",
    }),
    { code: "busy" },
  );
  await transport.close();
  await Promise.all(reads);
});
