import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyVernier() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./vernier-server-fixture.mjs", import.meta.url),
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
      source: { targetUserId: "forged" },
      periodUs: 1,
      channels: [7],
    });
    const r = await board.getActivity();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.data.activity.channels[1].channel, 31);
    assert(r.data.activity.channels[1].values instanceof Float32Array);
    assert.equal(
      r.data.activity.channels[1].sensor.maxPeriodUs,
      0xfedcba9876543210n,
    );
    assert.equal(r.data.activity.channels[1].sensor.unit, "N");
    assert.equal(r.data.activity.requestedPeriodUs, 10000);
    assert.deepEqual(r.data.activity.clock, { kind: "unspecified" });
    assert(r.raw.packet.raw instanceof Uint8Array);
    const e = await board.getEvents();
    assert.equal(e.status, "ok");
    assert.deepEqual(e.data.events.data.events, []);
    assert.equal(e.data.events.raw[0].packet.name, "start-time");
    await board.disconnect();
    return {
      workerHttp: true,
      typedNativeChannels: true,
      rawPackets: true,
      bigintMetadata: true,
      hostPinnedIdentity: true,
      clocklessNotices: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
