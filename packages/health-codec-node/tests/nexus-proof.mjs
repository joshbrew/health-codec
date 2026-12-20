import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyNexus(path) {
  const moduleUrl = new URL("./nexus-server-fixture.mjs", import.meta.url);
  moduleUrl.searchParams.set("file", path);
  const host = await startHealthDemoWorker({
    moduleUrl,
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
      path: "C:/untrusted.edf",
      source: { targetUserId: "forged" },
    });
    const e = await board.getEvents();
    assert.equal(e.status, "ok");
    assert.equal(e.data.events.data.events[0].code.value, "sleep é");
    assert.equal(e.data.events.data.events[0].clock.value, 0.125);
    assert.equal(e.raw.source.targetUserId, "fixture-owner");
    assert.equal(e.raw.header.format, "edf");
    const r = await board.getEeg();
    assert.equal(r.status, "ok");
    assert(r.data.eeg.channels[0].digital instanceof Int16Array);
    assert(r.data.eeg.channels[0].physical instanceof Float64Array);
    assert.equal(r.raw.record.onsetSeconds, 10.125);
    assert(r.data.eeg.done);
    assert.deepEqual(
      [...r.data.eeg.channels[0].digital],
      [-32768, -1, 0, 32767],
    );
    await board.disconnect();
    return {
      actualFileRangeReads: true,
      workerHttp: true,
      canonicalEvents: true,
      typedDigitalPhysical: true,
      pinnedPathOwner: true,
      optionalBackends: 0,
      physicalHardware: false,
      realBioTraceExport: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
