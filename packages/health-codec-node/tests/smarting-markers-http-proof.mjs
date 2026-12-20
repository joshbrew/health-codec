import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { markerStrings, markerIntegers } from "./smarting-source.mjs";
export async function proveSmartingMarkersHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./smarting-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["float32", "double64", "string", "int32"],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
  try {
    client = await connectHealthServer(host.url, { token: host.token });
    for (const format of ["string", "int32"]) {
      const board = await client.start(format, {}),
        r = await board.getEvents();
      assert.equal(r.status, "ok");
      assert.deepEqual(
        r.data.events.map((e) => e.code.value),
        format === "string" ? markerStrings : markerIntegers,
      );
      assert.deepEqual(
        r.data.events.map((e) => e.clock.value),
        [15.5, 15.25, 15.25, 14, 14, 14],
      );
      assert.equal(r.raw.batch.sampleRateHz, 0);
      assert.equal(r.raw.batch.source.targetUserId, "fixture-owner");
      assert.ok(
        format === "string"
          ? Array.isArray(r.raw.batch.channels[0].values)
          : r.raw.batch.channels[0].values instanceof Int32Array,
      );
      assert.equal((await board.getEeg()).status, "unsupported");
      await assert.rejects(board.command("writeMarker", 0));
      await board.disconnect();
    }
    return {
      authenticatedMarkerWorkerHttp: true,
      opaqueStringAndInt32: true,
      emptyZeroHeldUnicodeNulPreserved: true,
      originalTimestamps: true,
      canonicalWireOnly: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await client?.close();
    await host.close();
  }
}
