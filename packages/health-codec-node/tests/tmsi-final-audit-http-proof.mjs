import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveTmsiDirectoryHttp(model) {
  assert.ok(["saga", "apex"].includes(model));
  const host = await startHealthDemoWorker({
    moduleUrl: new URL(
      `./tmsi-${model}-management-server-fixture.mjs?scenario=large-directory`,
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
    const board = await client.start("board"),
      result = await board.command("getRecordings", 2000);
    assert.equal(result.data.recordings.length, 2000);
    assert.equal(result.data.atCapacity, true);
    assert.equal(result.data.recordings[1999].RecFileID, 1999);
    assert.equal(result.data.recordings[1999].StartTime.Year, 126);
    assert.equal(result.data.recordings[1999].StopTime.Year, -32768);
    assert.ok(result.data.recordings[1999].RecFileName instanceof Uint8Array);
    await board.disconnect();
  } finally {
    await client?.close();
    await host.close();
  }
}
