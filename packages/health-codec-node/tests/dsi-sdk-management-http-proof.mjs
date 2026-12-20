import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveDsiManagementHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "./dsi-sdk-management-server-fixture.mjs",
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
    const b = await client.start("board");
    assert.equal((await b.getProfile()).data.profile.acquisitionMode, 0);
    await b.command("startImpedance", {});
    await b.command("pump", 0);
    const r = (await b.command("getImpedance", [1, 0])).data;
    assert.equal(r.sources[0].value, -1);
    assert.equal(r.commonModeFault.value, -2.5);
    const logs = (await b.command("readMessages", 128)).data;
    assert.equal(logs.records[1].message.bytes[8], 255);
    assert.equal(typeof logs.droppedMessages, "bigint");
    assert.equal(
      (await b.command("getBattery", [0])).data.levels[0].value,
      50.25,
    );
    await assert.rejects(
      b.command("shutdown", {}),
      (e) => e.code === "forbidden",
    );
    await b.command("stopImpedance", {});
    await b.disconnect();
  } finally {
    await client?.close();
    await host.close();
  }
}
