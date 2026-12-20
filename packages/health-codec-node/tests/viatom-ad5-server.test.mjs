import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "AD5 owned startup,two native HR channels/raw serial/tail and transport-only receipts survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./fixtures/viatom-ad5-server.mjs", import.meta.url),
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
      const meter = await client.start("meter"),
        profile = (await meter.getProfile()).data.profile;
      assert.equal(profile.sdkModelId, 50);
      assert.equal(profile.lastControl.acknowledgement, "transport-write-only");
      assert.deepEqual(
        profile.lastControl.raw,
        Uint8Array.of(255, 253, 0, 0, 0, 0, 0, 0, 0, 0, 252),
      );
      assert.equal(profile.reportedSerial, "SYNTH001");
      assert.ok(profile.reportedSerialBytes instanceof Uint8Array);
      const hr = await meter.getHeartRate();
      assert.deepEqual(hr.data.heartRate.values, Uint8Array.of(123, 234));
      assert.deepEqual(hr.data.heartRate.channels, ["hr1", "hr2"]);
      assert.equal(hr.data.heartRate.unit, "native-hr-byte");
      assert.equal(hr.raw.source.targetUserId, "fixture-owner");
      assert.equal(hr.raw.clockBasis, "host-receipt");
      assert.equal(hr.raw.data.command, 42);
      assert.equal(hr.raw.frame.raw.length, 17);
      assert.deepEqual(
        hr.raw.data.unparsedTail,
        Uint8Array.of(16, 32, 64, 128),
      );
      const e = (await meter.getEvents()).raw;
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
