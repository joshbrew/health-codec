import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "four ECG config families and monitor mode descriptions retain raw typed data/user/clock through an explicit authenticated worker route",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-ecg-config-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["er1", "er2", "er3", "lepod"],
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
      for (const [id, sdkId] of [
        ["er1", 7],
        ["er2", 33],
        ["er3", 95],
        ["lepod", 96],
      ]) {
        const board = await client.start(id),
          r = (await board.getProfile()).data.profile,
          c = r.config;
        assert.equal(r.metadata.sdkModelId, sdkId);
        assert.equal(c.data.family, id);
        assert.equal(c.source.targetUserId, "fixture-owner");
        assert.equal(c.clockBasis, "host-receipt");
        assert.ok(c.raw instanceof Uint8Array);
        assert.ok(c.payload instanceof Uint8Array);
        assert.ok(c.data.raw instanceof Uint8Array);
        if (id === "er1") {
          assert.equal(c.data.vibration, true);
          assert.equal(c.data.threshold1, 150);
        } else if (id === "er2") {
          assert.equal(c.data.vector, -128);
          assert.equal(c.data.motionCount, -2);
          assert.equal(c.data.motionWindows, 65535);
        } else {
          assert.equal(c.data.logo, 254);
          assert.equal(c.data.isEuroStandard, true);
          assert.ok(c.data.reserved instanceof Uint8Array);
          assert.equal(r.mode.documentedMode, "st");
          assert.deepEqual(r.mode.documentedPassbandHz, [0.05, 40]);
          assert.equal(r.mode.raw.command, 0);
        }
      }
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
