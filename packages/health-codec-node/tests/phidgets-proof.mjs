import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyPhidgets() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./phidgets-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["bridge"],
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
    board = await client.start("bridge", {
      address: { deviceSerialNumber: 1 },
      source: { targetUserId: "other" },
      configuration: { bridge: { gain: 1 } },
    });
    const r = await board.getForce();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.data.force.values[0], 2);
    assert.ok(Number.isNaN(r.data.force.values[1]));
    assert.equal(r.data.force.nativeValues[0], 0.003);
    assert.equal(r.data.force.finite[1], 0);
    assert.ok(r.data.force.values instanceof Float64Array);
    const p = await board.getProfile();
    assert.equal(p.status, "ok");
    assert.equal(p.data.profile.address.deviceSerialNumber, 123456);
    assert.equal(p.data.profile.readback.dataIntervalMs, 8);
    const a = await board.getActivity();
    assert.equal(a.status, "ok");
    assert.equal(a.raw.events[0].args[0], 0.004);
    await board.disconnect();
    return {
      workerHttp: true,
      calibratedForceAndNative: true,
      pinnedSdkSelection: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
