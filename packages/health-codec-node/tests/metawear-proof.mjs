import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyMetaWear() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./metawear-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["motion"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, board;
  try {
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    board = await client.start("motion", {
      source: { targetUserId: "other" },
      acquisition: { accelerometer: { rangeG: 16 } },
    });
    const a = await board.getAccelerometer();
    assert.equal(a.status, "ok");
    assert.equal(a.raw.source.targetUserId, "fixture-owner");
    assert.equal(a.data.accelerometer.countsPerUnit, 8192);
    assert.deepEqual([...a.data.accelerometer.values], [1, -2, 0]);
    assert.ok(a.data.accelerometer.counts instanceof Int16Array);
    const t = await board.getTemperature();
    assert.equal(t.status, "ok");
    assert.equal(t.data.temperature.driver, 3);
    assert.equal(t.data.temperature.value, 25);
    const e = await board.getEvents();
    assert.equal(e.status, "ok");
    assert.equal(e.data.events.data.events[0].clock.kind, "utc-ms");
    assert.equal(e.data.events.data.events[0].code.value, 1);
    await board.disconnect();
    return {
      workerHttp: true,
      typedNativeSensors: true,
      ownerPinned: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
