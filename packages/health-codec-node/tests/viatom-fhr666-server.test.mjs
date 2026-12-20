import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "passive FHR666 status/raw audio,unknown packets,source identities and encoded-byte indices survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-fhr666-server.mjs",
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
      assert.equal(p.sdkModelId, 28);
      assert.equal(p.mode, "passive-zero-write");
      assert.equal(p.lastInfo.volumeRaw, 6);
      assert.equal(p.lastInfo.batteryLevelRaw, 6);
      assert.ok(p.lastInfo.raw instanceof Uint8Array);
      assert.equal(
        p.identity,
        "selected-link-and-stable-reported-name-not-serial",
      );
      const h = await d.getHeartRate();
      assert.deepEqual(h.data.heartRate.values, Uint8Array.of(123));
      assert.equal(h.raw.source.targetUserId, "fixture-owner");
      assert.equal(h.raw.source.connectionId, "fhr666-fixture");
      assert.equal(h.raw.frame.declaredLengthRaw, 15);
      assert.equal(h.raw.frame.raw.length, 20);
      assert.deepEqual(h.raw.frame.trailerRaw, Uint8Array.of(18, 52));
      const a = (await d.getAudio()).data.audio;
      assert.deepEqual(a.raw, Uint8Array.of(165, 90, 0, 255, 128));
      assert.equal(a.encoding, "unspecified");
      assert.equal(a.sampleRateHz, null);
      assert.equal(a.channels, null);
      assert.equal(a.startByteIndex, 0);
      assert.equal((await d.getEvents()).raw.data.reason, "unknown-command");
      assert.equal((await d.getAudio()).data.audio.startByteIndex, 5);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
