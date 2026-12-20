import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "paired optical uint32/signed views and source clocks survive authenticated separate-worker HTTP without changing HR queries",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-raw-ppg-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ring"],
        allowedOrigins: [],
        sockets: false,
      });
      const { encodeHealthWire } = await import("health-codec/rpc/wire");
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
      const d = await client.start("ring"),
        r = await d.getPpg();
      assert.equal(r.status, "ok");
      assert.equal(r.data.ppg.kind, "samples");
      assert.ok(r.data.ppg.infrared instanceof Uint32Array);
      assert.deepEqual([...r.data.ppg.infrared], [4294967295, 156]);
      assert.ok(r.data.ppg.redSdkSigned instanceof Int32Array);
      assert.deepEqual([...r.data.ppg.redSdkSigned], [-2147483648, 246]);
      assert.deepEqual([...r.data.ppg.motion], [255, 0]);
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.clockBasis, "host-receipt");
      assert.equal(r.raw.startIndex, 0);
      assert.equal((await d.getPpg()).raw.startIndex, 2);
      assert.deepEqual(
        [...(await d.getHeartRate()).data.heartRate.values],
        [511],
      );
      assert.equal((await d.getProfile()).data.profile.sdkModelId, 6);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
