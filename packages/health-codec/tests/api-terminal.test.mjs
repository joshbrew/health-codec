import test from "node:test";
import assert from "node:assert/strict";
import {
  createHealthApi,
  healthReady,
  healthReading,
} from "../dist/api/index.js";
test("a fulfilled terminal command returns its native result after disconnect and requires fresh setup", async () => {
  let setups = 0,
    closed = 0;
  const receipt = { sdkReturned: true, raw: new Uint8Array([0, 255]) };
  const definition = {
    id: "terminal-fixture",
    transport: "native",
    setup: async () => healthReady({ generation: ++setups }),
    disconnect: async () => {
      closed++;
    },
    getEeg: async () => healthReading({ generation: setups }),
    terminalCommands: ["reset"],
    commands: {
      reset: async () => receipt,
      inspect: async () => ({ ready: true }),
    },
  };
  const d = createHealthApi({ d: definition }).device("d");
  await d.start();
  assert.equal((await d.command("inspect")).status, "ok");
  assert.equal(closed, 0);
  const result = await d.command("reset");
  assert.equal(result.status, "ok");
  assert.equal(result.data, receipt);
  assert.equal(closed, 1);
  assert.equal(d.state(), "setup-required");
  assert.equal((await d.getEeg()).status, "setup-required");
  await d.start();
  assert.equal(setups, 2);
  assert.equal((await d.getEeg()).data.eeg.generation, 2);
  await d.disconnect();
});
test("a rejected terminal command preserves a healthy connection and sanitized native error code", async () => {
  let closed = 0;
  const d = createHealthApi({
    d: {
      id: "fixture",
      transport: "native",
      setup: async () => healthReady({}),
      disconnect: async () => {
        closed++;
      },
      terminalCommands: ["reset"],
      commands: {
        reset: async () => {
          throw Object.assign(new Error("private"), { code: "busy" });
        },
      },
    },
  }).device("d");
  await d.start();
  const result = await d.command("reset");
  assert.equal(result.status, "source-error");
  assert.equal(result.code, "busy");
  assert.equal(d.state(), "ready");
  assert.equal(closed, 0);
  await d.disconnect();
});
test("invalid terminal command declarations fail before any source opens", () => {
  const d = {
    id: "fixture",
    transport: "native",
    setup: async () => healthReady({}),
    commands: { reset: async () => null },
  };
  for (const terminalCommands of [
    "reset",
    ["missing"],
    ["reset", "reset"],
    [null],
  ])
    assert.throws(
      () => createHealthApi({ d: { ...d, terminalCommands } }),
      /Invalid terminal/,
    );
});
