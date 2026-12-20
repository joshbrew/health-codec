import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, createConnection } from "node:net";
import { once } from "node:events";
import { createHealthApi } from "health-codec/api";
import { createDevices } from "../examples/sysmex-cn-devices.mjs";
const tick = () => new Promise((r) => setImmediate(r));
async function bind(port = 0) {
  const s = createServer();
  s.listen(port, "127.0.0.1");
  await once(s, "listening");
  return s;
}
async function freePort() {
  const s = await bind(),
    port = s.address().port;
  await new Promise((r) => s.close(r));
  return port;
}
function example(t, port) {
  const names = [
      "HEALTH_CODEC_LAB_MODEL",
      "HEALTH_CODEC_LAB_BIND",
      "HEALTH_CODEC_LAB_PORT",
      "HEALTH_CODEC_LAB_PEER",
    ],
    old = names.map((k) => process.env[k]);
  process.env.HEALTH_CODEC_LAB_MODEL = "CN-6500";
  process.env.HEALTH_CODEC_LAB_BIND = "127.0.0.1";
  process.env.HEALTH_CODEC_LAB_PORT = String(port);
  process.env.HEALTH_CODEC_LAB_PEER = "127.0.0.1";
  t.after(() =>
    names.forEach((k, i) =>
      old[i] === undefined ? delete process.env[k] : (process.env[k] = old[i]),
    ),
  );
  const registrations = createDevices({
    source: (deviceId, transport) => ({
      targetUserId: "synthetic-owner",
      connectionId: "example",
      deviceId,
      transport,
    }),
  });
  return createHealthApi({ lab: registrations.lab.device }).device("lab");
}
async function peer(port) {
  for (let i = 0; i < 100; i++) {
    const p = createConnection({ host: "127.0.0.1", port });
    p.on("error", () => {});
    try {
      await once(p, "connect");
      return p;
    } catch (e) {
      p.destroy();
      if (i === 99) throw e;
      await new Promise((r) => setTimeout(r, 5));
    }
  }
}
test("runnable registration closes a failed-bind listener and permits a fresh setup after the conflict ends", async (t) => {
  const occupied = await bind(),
    port = occupied.address().port,
    lab = example(t, port);
  await assert.rejects(lab.start({}), { name: "HealthStartError" });
  assert.equal(lab.api.lastCloseResult.portClosed, false);
  await new Promise((r) => occupied.close(r));
  const next = example(t, port),
    starting = next.start({}),
    p = await peer(port);
  await starting;
  await next.disconnect();
  p.destroy();
  const rebound = await bind(port);
  await new Promise((r) => rebound.close(r));
  assert.equal(next.api.lastCloseResult.forced, false);
});
test("runnable registration aborts its waiting receiver and releases the owned listener", async (t) => {
  const port = await freePort(),
    lab = example(t, port),
    life = new AbortController(),
    starting = lab.start({ signal: life.signal });
  const failed = assert.rejects(starting, {
    name: "HealthStartError",
    code: "aborted",
  });
  await tick();
  await tick();
  life.abort();
  await failed;
  const deadline = performance.now() + 1000;
  while (!lab.api.lastCloseResult && performance.now() < deadline) await tick();
  const rebound = await bind(port);
  await new Promise((r) => rebound.close(r));
  assert.equal(lab.api.lastCloseResult.nativeAcquisitionStopped, false);
});

test("trusted demo pins each selected model to its own configured source label before starting", (t) => {
  const names = [
      "HEALTH_CODEC_LAB_MODEL",
      "HEALTH_CODEC_LAB_BIND",
      "HEALTH_CODEC_LAB_PORT",
      "HEALTH_CODEC_LAB_PEER",
    ],
    old = names.map((k) => process.env[k]);
  t.after(() =>
    names.forEach((k, i) =>
      old[i] === undefined ? delete process.env[k] : (process.env[k] = old[i]),
    ),
  );
  process.env.HEALTH_CODEC_LAB_BIND = "127.0.0.1";
  process.env.HEALTH_CODEC_LAB_PEER = "127.0.0.1";
  process.env.HEALTH_CODEC_LAB_PORT = "5000";
  for (const model of ["CN-3000", "CN-6000", "CN-3500", "CN-6500"]) {
    process.env.HEALTH_CODEC_LAB_MODEL = model;
    let id;
    const registrations = createDevices({
      source: (deviceId, transport) => {
        id = deviceId;
        return {
          targetUserId: "owner",
          connectionId: "example",
          deviceId,
          transport,
        };
      },
    });
    assert.equal(id, "configured-" + model.toLowerCase().replace("-", ""));
    assert.equal(registrations.lab.device.id, "sysmex-cn:9.03:" + model);
  }
  process.env.HEALTH_CODEC_LAB_MODEL = "auto";
  assert.throws(
    () =>
      createDevices({
        source: () => {
          throw Error("source should not be selected");
        },
      }),
    /Configure the trusted/,
  );
});
