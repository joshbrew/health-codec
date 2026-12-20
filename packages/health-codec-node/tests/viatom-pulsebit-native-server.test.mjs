import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "Pulsebit and HHM4 compact native download/clean-close expose typed finite data through authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pulsebit-native-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["pulsebit", "hhm4"],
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
      for (const [id, model, sdkId] of [
        ["pulsebit", "Pulsebit", 9],
        ["hhm4", "HHM4", 76],
      ]) {
        const d = await client.start(id),
          p = (await d.getProfile()).data.profile;
        assert.equal(p.model, model);
        assert.equal(p.sdkModelId, sdkId);
        assert.equal(p.index.userSlot, 2);
        const r = await d.getEcg();
        assert.ok(r.data.ecg.values instanceof Int16Array);
        assert.equal(r.data.ecg.values[0], -32768);
        assert.equal(r.raw.source.targetUserId, "fixture-owner");
        assert.equal(r.data.ecg.sourceSampleRateHz, null);
        const hr = await d.getHeartRate();
        assert.ok(hr.data.heartRate.values instanceof Uint16Array);
        assert.equal(hr.data.heartRate.values.at(-1), 65535);
      }
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
