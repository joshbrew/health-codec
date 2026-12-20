import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyMovisens() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./movisens-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["board"],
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
    board = await client.start("board", {
      protocol: "gattlib-5",
      source: { targetUserId: "forged" },
      subscriptions: ["other"],
    });
    const r = await board.getHeartRate();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert(r.data.heartRate.raw instanceof Uint8Array);
    assert.equal(r.data.heartRate.samples[0].data.hrMean, 72);
    assert.equal(r.data.heartRate.samples[1].timeMs, 16909120000);
    const h = await board.getHrv();
    assert.equal(h.status, "ok");
    assert.equal(h.data.hrv.samples[0].data.rmssd, 31);
    assert.equal(h.data.hrv.samples[0].timeMs, null);
    const e = await board.getEvents();
    assert.equal(e.status, "ok");
    assert.deepEqual(e.data.events.data.events, []);
    assert.equal(
      e.data.events.raw[0].decoded.samples[0].native.tapMarker,
      16909060,
    );
    await board.disconnect();
    return {
      workerHttp: true,
      typedNativeFields: true,
      rawAttributes: true,
      bufferedUtc: true,
      clocklessLive: true,
      canonicalClocklessMarkers: true,
      hostPinnedIdentity: true,
      optionalBackends: 0,
      physicalHardware: false,
      actualPairing: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
