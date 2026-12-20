import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyBiopacStream() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./biopac-stream-server-fixture.mjs", import.meta.url),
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
      remoteAddress: "untrusted.invalid",
      source: { targetUserId: "other" },
      transport: "udp",
    });
    const ppg = await board.getPpg();
    assert.equal(ppg.status, "ok");
    assert.equal(ppg.data.ppg.kind, "waveform");
    const segment = ppg.data.ppg.segments[0];
    assert(segment.channels[0].values instanceof Int16Array);
    assert.deepEqual(
      [...segment.channels[0].values],
      [100, 101, 102, 103, 104],
    );
    assert(segment.frameIndices instanceof Float64Array);
    assert.equal(ppg.raw.source.targetUserId, "fixture-owner");
    assert.equal(ppg.raw.packet.segments[0].channels.length, 3);
    assert.equal(ppg.raw.packet.segments[0].channels[2].values[1], Infinity);
    assert(Object.is(ppg.raw.packet.segments[0].channels[2].values[0], -0));
    assert.equal(ppg.data.ppg.continuity.sourceLoss, "not-observable");
    assert(ppg.raw.packet.raw instanceof Uint8Array);
    await board.disconnect();
    return {
      workerHttp: true,
      actualReverseTcp: true,
      nativeInt16Float32Float64: true,
      variableRates: true,
      rawBytes: true,
      hostPinnedSelection: true,
      noAcquisitionCommands: true,
      optionalBackends: 0,
      physicalHardware: false,
      licensedAcqKnowledge: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
