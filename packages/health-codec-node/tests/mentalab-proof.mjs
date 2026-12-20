import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyMentalab() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./mentalab-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["exg", "orientation", "markers"],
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
    for (const kind of ["exg", "orientation", "markers"]) {
      const board = await client.start(kind, {
        uid: "other",
        deviceName: "other",
        source: { targetUserId: "other" },
      });
      boards.push(board);
      const r =
        await board[
          kind === "exg"
            ? "getEeg"
            : kind === "orientation"
              ? "getMagnetometer"
              : "getEvents"
        ]();
      assert.equal(r.status, "ok");
      assert.equal(r.raw.batch.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.mentalab.clock, "publisher-push-time-no-utc");
      assert(r.raw.mentalab.descriptor.metadata.xml.includes("Explore_Test"));
      if (kind === "exg") {
        assert(r.data.eeg.channels[0].values instanceof Float32Array);
        assert(Number.isNaN(r.data.eeg.channels[0].values[2]));
      } else if (kind === "orientation") {
        assert.equal(r.data.magnetometer.unit, "mgauss");
        assert(r.data.magnetometer.quaternion.w instanceof Float32Array);
        assert.equal(r.raw.mentalab.channels.length, 13);
      } else {
        assert.deepEqual(
          r.data.events.data.events.map((e) => e.code.value),
          ["sw_7", "sw_7", "日本語🙂"],
        );
        assert.equal(r.data.events.done, false);
        assert.equal(r.raw.batch.sampleRateHz, 0);
      }
      await board.disconnect();
    }
    return {
      workerHttp: true,
      outletKinds: 3,
      typedMotionQuaternion: true,
      unicodeCanonicalEvents: true,
      fullMetadataAndRows: true,
      sourceClocks: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    for (const board of boards) await board.disconnect();
    await client?.close();
    await host.close();
  }
}
