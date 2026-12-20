import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyPowerLab(pythonExecutable) {
  const moduleUrl = new URL("./powerlab-server-fixture.mjs", import.meta.url);
  moduleUrl.searchParams.set("pythonExecutable", pythonExecutable);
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
      documentFullName: "C:\\untrusted.adicht",
      channels: [999],
      pythonExecutable: "untrusted.exe",
    });
    const p = await board.getPpg();
    assert.equal(p.status, "ok");
    assert(p.data.ppg.channels[0].values instanceof Float64Array);
    assert(Object.is(p.data.ppg.channels[0].values[0], -0));
    assert(Number.isNaN(p.data.ppg.channels[0].values[1]));
    assert.equal(p.data.ppg.channels[0].values[2], Infinity);
    assert.equal(p.raw.channels.length, 2);
    assert.equal(p.raw.documentBefore.FullName, "C:\\fixture\\capture.adicht");
    assert.equal(p.raw.source.targetUserId, "fixture-owner");
    assert.equal(p.data.ppg.acquisitionTime, "not-provided");
    const e = await board.getEvents();
    assert.equal(e.status, "ok");
    assert.equal(e.raw.events.length, 7);
    assert.equal(e.data.events.data.events.length, 1);
    assert.equal(e.data.events.data.events[0].clock.value, 3);
    await board.disconnect();
    return {
      actualPythonProcess: true,
      workerHttp: true,
      ownedSta: true,
      typedFloat64AndRawValues: true,
      sevenNativeCallbacks: true,
      canonicalCommentClock: true,
      hostPinnedDocument: true,
      optionalBackends: 0,
      physicalHardware: false,
      licensedLabChart: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
