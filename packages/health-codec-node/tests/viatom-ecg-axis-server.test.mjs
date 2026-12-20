import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "six added ECG model profiles and ER1 signed flat axis data cross authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-ecg-axis-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: [
          "lepu-er1",
          "cmtouch",
          "lepu-er2",
          "ezy-hb-01",
          "m12",
          "m5",
        ],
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
        ["lepu-er1", "LEPU ER1", 184],
        ["cmtouch", "CMTouch", 165],
        ["lepu-er2", "LEPU-ER2", 168],
        ["ezy-hb-01", "EZY-HB-01", 229],
        ["m12", "M12", 152],
        ["m5", "M5", 176],
      ]) {
        const d = await client.start(id),
          p = (await d.getProfile()).data.profile;
        assert.equal(p.model, model);
        assert.equal(p.sdkModelId, sdkId);
        if (model === "LEPU ER1") {
          const r = await d.getAccelerometer();
          assert.equal(r.status, "ok");
          assert.ok(r.data.accelerometer.values instanceof Int16Array);
          assert.deepEqual(
            [...r.data.accelerometer.values],
            [-32768, -1, 0, 1, 32767],
          );
          assert.equal(r.data.accelerometer.axisOrder, null);
          assert.equal(r.data.accelerometer.sampleRateHz, null);
          assert.equal(r.data.accelerometer.samplingRateRaw, 255);
          assert.equal(r.raw.frame.command, 9);
          assert.equal(r.raw.source.targetUserId, "fixture-owner");
          assert.equal(r.raw.clockBasis, "host-receipt");
          assert.ok(r.raw.frame.raw instanceof Uint8Array);
          assert.equal((await d.getEcg()).raw.index, 1);
        } else assert.equal((await d.getEcg()).status, "ok");
      }
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
