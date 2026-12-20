import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { startNicFixture } from "./neuroelectrics-tcp-fixture.mjs";
export async function proveNeuroelectricsTcpHttp() {
  const f = await startNicFixture();
  let host, client, board;
  try {
    const moduleUrl = new URL(
      "./neuroelectrics-tcp-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(f.port));
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["board"],
      allowedOrigins: [],
      sockets: false,
    });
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
    board = await client.start("board", {});
    const r = await board.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.eeg.channels[0].values[0], 16777217);
    assert.ok(r.raw.packet.bytes instanceof Uint8Array);
    assert.ok(r.data.eeg.channels[0].values instanceof Int32Array);
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.clock, "connection-local-count-no-source-timestamp");
    assert.deepEqual(
      JSON.parse(r.raw.clockId.slice("neuroelectrics-tcp:".length)),
      ["fixture-owner", r.raw.source.connectionId, "board"],
    );
    assert.equal(r.raw.packet.markers[0], -2);
    const receipt = (await board.command("writeMarker", -9)).data;
    assert.equal(receipt.nicAcknowledged, false);
    assert.equal(
      new TextDecoder().decode(receipt.bytes),
      "<TRIGGER>-9</TRIGGER>",
    );
    await assert.rejects(board.command("startStimulation", {}));
    return {
      actualTcpSocket: true,
      authenticatedWorkerHttp: true,
      originalInt32AndFrameBytes: true,
      explicitMarkerAllowlist: true,
      noSourceClockInvented: true,
      sourceScopedClock: true,
      canonicalWireOnly: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host?.close();
    await f.close();
  }
}
