import test from "node:test";
import assert from "node:assert/strict";
import { HealthRpcAdmission } from "../dist/rpc/types.js";
const command = (name = "stop", deviceId = "hands") => ({
  operation: "command",
  command: name,
  deviceId,
});
const listing = (reservedCommands = ["stop"]) => ({
  devices: [
    {
      source: { handleId: "hands" },
      capabilities: { commands: ["stop", "output"], reservedCommands },
    },
  ],
});
test("ordinary,reserved and terminal RPC lanes are independently bounded with idempotent release", () => {
  const a = new HealthRpcAdmission(1);
  a.learn(listing());
  const read = a.acquire({ operation: "read" }),
    stop = a.acquire(command()),
    close = a.acquire({ operation: "close" });
  for (const c of [{ operation: "read" }, command(), { operation: "close" }])
    assert.throws(() => a.acquire(c), { code: "busy" });
  read();
  read();
  const again = a.acquire({ operation: "read" });
  again();
  stop();
  close();
  assert.equal(a.lane(command()), "reserved");
  assert.equal(a.lane(command("output")), "ordinary");
});
test("reserved hints are scoped to a device and cannot be claimed by request fields", () => {
  const a = new HealthRpcAdmission(1);
  a.learn(listing());
  assert.equal(a.lane(command("stop", "other")), "ordinary");
  assert.equal(a.lane({ ...command("output"), reserved: true }), "ordinary");
  assert.equal(
    a.lane({ operation: "disconnect", deviceId: "hands" }),
    "reserved",
  );
  const held = a.acquire(command());
  assert.throws(() => a.acquire({ operation: "disconnect" }), { code: "busy" });
  assert.doesNotThrow(() => a.acquire({ operation: "close" })());
  held();
});
test("learning is atomic,bounded and snapshots host declarations", () => {
  const a = new HealthRpcAdmission(),
    l = listing();
  a.learn(l);
  l.devices[0].capabilities.reservedCommands.length = 0;
  assert.equal(a.lane(command()), "reserved");
  for (const invalid of [
    null,
    {},
    { devices: Array(129).fill({}) },
    listing(["missing"]),
    listing(["stop", "stop"]),
    listing("stop"),
    listing(null),
    { devices: [...listing().devices, ...listing().devices] },
  ])
    assert.throws(() => a.learn(invalid), { code: "transport" });
  assert.equal(a.lane(command()), "reserved");
  a.learn(listing([]));
  assert.equal(a.lane(command()), "ordinary");
});
test("unadvertised commands have no reserved admission and invalid limits fail", () => {
  for (const bound of [0, 33, 1.2, NaN])
    assert.throws(() => new HealthRpcAdmission(bound), { code: "input" });
  const a = new HealthRpcAdmission(1),
    held = a.acquire({ operation: "read" });
  assert.throws(() => a.acquire(command()), { code: "busy" });
  held();
});
