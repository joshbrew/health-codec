import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "MD1000 typed identity,explicit startup and raw shared HR/serial/tail records survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-md1000-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["meter"],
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
      const d = await client.start("meter"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.model, "MD1000AF4");
      assert.equal(p.sdkModelId, 12);
      assert.equal(p.profile, "md1000af4-sdk139");
      assert.equal(p.lastControl.acknowledgement, "transport-write-only");
      assert.deepEqual(
        p.lastControl.raw,
        Uint8Array.of(255, 253, 0, 0, 0, 0, 0, 0, 0, 0, 252),
      );
      assert.ok(p.reportedSerialBytes instanceof Uint8Array);
      const h = await d.getHeartRate();
      assert.deepEqual(h.data.heartRate.values, Uint8Array.of(123, 234));
      assert.equal(h.data.heartRate.unit, "native-hr-byte");
      assert.equal(h.raw.source.targetUserId, "fixture-owner");
      assert.equal(h.raw.source.connectionId, "md1000-fixture");
      assert.equal(h.raw.frame.family, "ad5");
      assert.equal(h.raw.clockBasis, "host-receipt");
      assert.deepEqual(h.raw.data.unparsedTail, Uint8Array.of(16, 32, 64, 128));
      const e = (await d.getEvents()).raw;
      assert.equal(e.data.hr1, 0);
      assert.equal(e.data.hr2, 255);
      assert.equal(e.data.command, 255);
      assert.equal(e.index, 1);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
