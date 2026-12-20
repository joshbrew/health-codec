import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyNovel() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./novel-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["pedar", "loadsol"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, p, l;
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
    p = await client.start("pedar", {
      source: { targetUserId: "other" },
      path: "not-a-host-path",
    });
    const r = await p.getPressure();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.data.pressure.channels.length, 198);
    assert.equal(r.data.pressure.channels[0].values[0], 0.25);
    assert.ok(Number.isNaN(r.data.pressure.channels[2].values[0]));
    assert.ok(Object.is(r.data.pressure.channels[1].values[0], -0));
    assert.ok(r.data.pressure.channels[0].times instanceof Float64Array);
    const profile = await p.getProfile();
    assert.equal(profile.data.profile.geometry, "not-present");
    l = await client.start("loadsol", {
      columns: [{ label: "wrong", unit: "kg", kind: "force" }],
    });
    const force = await l.getForce(),
      acc = await l.getAccelerometer();
    assert.equal(force.status, "ok");
    assert.equal(acc.status, "ok");
    assert.equal(force.data.force.channels[0].values[0], 1000.25);
    assert.equal(force.data.force.channels[3].times[0], 0.005);
    assert.equal(acc.data.accelerometer.channels[0].times[0], 0.027);
    assert.ok(Number.isNaN(acc.data.accelerometer.channels[1].values[0]));
    assert.equal(acc.data.accelerometer.channels[2].values[0], Infinity);
    return {
      workerHttp: true,
      pedar198Channels: true,
      loadsolIndependentClocks: true,
      pinnedHostFilesAndLayout: true,
      exactTypedWire: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await p?.disconnect();
    await l?.disconnect();
    await client?.close();
    await host.close();
  }
}
