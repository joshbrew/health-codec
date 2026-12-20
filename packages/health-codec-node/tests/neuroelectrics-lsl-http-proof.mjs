import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveNeuroelectricsLslHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "./neuroelectrics-lsl-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "fixture-owner",
    deviceIds: ["eeg", "accelerometer", "events", "quality"],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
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
    for (const [kind, getter] of [
      ["eeg", "getEeg"],
      ["accelerometer", "getAccelerometer"],
      ["events", "getEvents"],
      ["quality", "getProfile"],
    ]) {
      const board = await client.start(kind, {}),
        r = await board[getter]();
      assert.equal(r.status, "ok");
      assert.equal(r.raw.batch.source.targetUserId, "fixture-owner");
      assert.deepEqual([...r.raw.batch.timestamps], [12.5, 12.4, 12.4]);
      assert.ok(
        r.raw.neuroelectrics.descriptor.metadata.xml.includes(
          "preserve-extension",
        ),
      );
      if (kind === "events") {
        assert.ok(r.raw.batch.channels[0].values instanceof Int32Array);
        assert.deepEqual(
          r.data.events.map((e) => e.code.value),
          [16777217, 0, -2147483648],
        );
      } else assert.ok(r.raw.batch.channels[0].values instanceof Float32Array);
      await assert.rejects(
        board.command("push", {}),
        (e) => e.code === "forbidden",
      );
      await board.disconnect();
    }
    return {
      workerHttp: true,
      allFourProfiles: true,
      exactInt32Events: true,
      originalFloat32AndXml: true,
      originalLslTimestamps: true,
      canonicalWireOnly: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await client?.close();
    await host.close();
  }
}
