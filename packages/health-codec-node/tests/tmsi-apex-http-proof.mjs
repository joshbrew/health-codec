import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveApexHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./tmsi-apex-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["board", "impedance"],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
  try {
    client = await connectHealthServer(host.url, { token: host.token });
    const b = await client.start("board"),
      r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.words[1][0], 0x7fc12345);
    assert.equal(r.raw.words[3][0], 0xffffffff);
    assert.equal(r.data.eeg.channels[0].channelIndex, 8);
    assert.equal(r.data.eeg.unit, "device-native");
    assert.equal(typeof r.raw.receivedTimeNs, "bigint");
    assert.equal(
      (await b.command("getPowerStatus", {})).data.BatAverageCurrent,
      -30,
    );
    assert.equal((await b.command("getClock", {})).data.Year, 126);
    assert.equal(
      (await b.command("getConfiguration", {})).data.channels[1].ChanDivider,
      -1,
    );
    await assert.rejects(
      b.command("setConfiguration", {}),
      (e) => e.code === "forbidden",
    );
    await b.disconnect();
    const imp = await client.start("impedance"),
      v = (await imp.command("getImpedance", {})).data;
    assert.deepEqual([...v.records.channelIndices], [3, 8, 65535, 3]);
    assert.deepEqual([...v.records.real], [-32768, -2, 7, 1]);
    assert.deepEqual([...v.records.knownMetadata], [1, 1, 0, 1]);
    assert.equal(v.packedRecords.length, 24);
    await imp.disconnect();
  } finally {
    await client?.close();
    await host.close();
  }
}
