import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyBiopac() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./biopac-server-fixture.mjs", import.meta.url),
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
      url: "http://untrusted.invalid/RPC2",
      allowMutations: true,
      mapping: { eeg: [{ type: "analog", index: 9 }] },
    });
    const ppg = await board.getPpg();
    assert.equal(ppg.status, "ok");
    assert.equal(ppg.data.ppg.kind, "latest-values");
    assert.equal(ppg.data.ppg.channels[0].value, -0.125);
    assert.equal(ppg.data.ppg.channels[0].label, "fixture finger");
    assert.equal(ppg.data.ppg.clock, "not-provided");
    assert.equal(ppg.raw.raw.method, "acq.getMostRecentSampleValueArray");
    assert.equal(ppg.raw.data[1].vendor, "retained");
    assert(ppg.raw.raw.xml.includes("methodResponse"));
    const hr = await board.getHeartRate();
    assert.equal(hr.status, "ok");
    assert.equal(hr.data.heartRate.channels[0].value, 62.5);
    assert.equal(hr.data.heartRate.graphIdentity, "not-provided");
    await board.disconnect();
    return {
      workerHttp: true,
      actualXmlRpcLoopback: true,
      hostPinnedEndpointAndMapping: true,
      fullNativeXml: true,
      unknownSourceClock: true,
      optionalBackends: 0,
      licensedAcqKnowledge: false,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
