import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyDsi() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./dsi-server-fixture.mjs", import.meta.url),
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
      uid: "other",
      source: { targetUserId: "other" },
    });
    const r = await board.getEeg();
    assert.equal(r.status, "ok");
    assert(r.data.eeg.channels[0].values instanceof Float32Array);
    assert.deepEqual([...r.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
    assert.equal(r.raw.batch.channels.length, 4);
    assert.equal(r.raw.batch.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.dsi.reference, "A1/2+A2/2");
    assert.equal(r.raw.dsi.clock, "publisher-push-time-no-utc");
    assert(r.raw.dsi.descriptor.metadata.xml.includes("WearableSensing"));
    const events = await board.getEvents();
    assert.equal(events.status, "ok");
    assert.deepEqual(
      events.data.events.map((e) => e.code.value),
      [7, 7],
    );
    assert.deepEqual(
      events.data.events.map((e) => e.clock.value),
      [12.503, 12.506],
    );
    assert.equal(events.raw.batch.native.droppedSamples, null);
    await board.disconnect();
    return {
      workerHttp: true,
      ownedFloat32: true,
      sourceClocks: true,
      fullXml: true,
      canonicalEvents: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
