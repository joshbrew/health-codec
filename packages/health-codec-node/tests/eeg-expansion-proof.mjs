import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyEegExpansion() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./eeg-expansion-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: [
      "ironbci-32",
      "neuropawn-knight",
      "neuropawn-knight-imu",
      "biolistener",
    ],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
  const boards = [];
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
    for (const id of [
      "ironbci-32",
      "neuropawn-knight",
      "neuropawn-knight-imu",
      "biolistener",
    ]) {
      const board = await client.start(id, {
        boardId: -1,
        params: { serial_port: "untrusted" },
        source: { targetUserId: "other" },
      });
      boards.push(board);
      const r = await board.getEeg();
      assert.equal(r.status, "ok");
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert(r.data.eeg.channels[0].values instanceof Float64Array);
      assert.equal(
        r.raw.channels.length,
        id === "ironbci-32" ? 35 : id === "neuropawn-knight-imu" ? 22 : 13,
      );
      if (id === "neuropawn-knight-imu") {
        const motion = await board.getMagnetometer();
        assert.equal(motion.status, "ok");
        assert.deepEqual(
          motion.data.magnetometer.channels.map((c) => c.key),
          ["row:17", "row:18", "row:19"],
        );
        assert.equal(motion.data.magnetometer.channels[0].unit, "unknown");
      }
      if (id === "biolistener") {
        const temp = await board.getTemperature();
        assert.equal(temp.status, "ok");
        assert.equal(temp.data.temperature.sampleRateHz, 50);
        assert.equal(temp.raw.channels[8].values[0], 8);
      }
      await board.disconnect();
    }
    return {
      workerHttp: true,
      models: 4,
      fullNativeRows: true,
      independentPresets: true,
      unknownMotionUnits: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    for (const b of boards) await b.disconnect();
    await client?.close();
    await host.close();
  }
}
