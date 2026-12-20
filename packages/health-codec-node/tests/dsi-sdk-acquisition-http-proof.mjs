import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveDsiSdkHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "./dsi-sdk-acquisition-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "fixture-owner",
    deviceIds: ["board"],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
  try {
    client = await connectHealthServer(host.url, { token: host.token });
    const b = await client.start("board"),
      r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert.ok(r.data.eeg.channels[0].values instanceof Float64Array);
    assert.ok(Object.is(r.raw.channelRows[0][0], -0));
    assert.equal(r.raw.sourceRows[1][0], 4294967295);
    assert.equal(r.raw.metadata.sources[1].name.bytes[0], 255);
    assert.equal(r.data.eeg.packetTimes[0], 2.999);
    assert.equal(typeof r.raw.receivedTimeNs, "bigint");
    assert.equal(
      (await b.command("getStatus", {})).data.overflowedSamples,
      (1n << 54n) + 3n,
    );
    await assert.rejects(
      b.command("chooseChannels", {}),
      (e) => e.code === "forbidden",
    );
    await b.disconnect();
  } finally {
    await client?.close();
    await host.close();
  }
}
