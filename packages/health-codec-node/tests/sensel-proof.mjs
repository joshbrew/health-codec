import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifySensel() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./sensel-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["morph"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, d;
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
    d = await client.start("morph", {
      serial: "other",
      source: { targetUserId: "other" },
      contentMask: 1,
    });
    const p = await d.getProfile();
    assert.equal(p.status, "ok");
    assert.equal(p.data.profile.serial, "SM-SYNTHETIC");
    const r = await d.getForce();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.kind, "frame");
    assert.equal(r.data.force.image.values[1], 2);
    assert.equal(r.raw.frame.labels.values[0], 2);
    assert.ok(r.raw.frame.forceImage.rawCounts instanceof Uint16Array);
    assert.ok(r.raw.frame.forceImage.values instanceof Float32Array);
    const a = await d.getAccelerometer();
    assert.equal(a.data.accelerometer.values[0], -32768);
    assert.equal(a.data.accelerometer.unit, "native-count");
    const e = await d.getEvents();
    assert.equal(e.data.events.data.events[0].clock.value, 0xffffffff);
    await d.disconnect();
    return {
      workerHttp: true,
      syntheticCdc: true,
      forceLabelsAndContacts: true,
      exactTypedWire: true,
      pinnedHostSelection: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await d?.disconnect();
    await client?.close();
    await host.close();
  }
}
