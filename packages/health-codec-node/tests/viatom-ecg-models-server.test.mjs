import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "six model/four-family ECG sources retain concrete profiles,typed signal arrays and user ownership through authenticated worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-ecg-models-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["er1s", "hhm1", "duoek", "hhm3", "er3", "lepod-pro"],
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
      for (const [id, model, sdkModelId, family] of [
        ["er1s", "ER1S", 127, "er1"],
        ["hhm1", "HHM1", 73, "er1"],
        ["duoek", "DuoEK", 8, "er2"],
        ["hhm3", "HHM3", 75, "er2"],
        ["er3", "ER3", 95, "er3"],
        ["lepod-pro", "Lepod Pro", 151, "lepod"],
      ]) {
        const d = await client.start(id),
          p = await d.getProfile();
        assert.equal(p.data.profile.model, model);
        assert.equal(p.data.profile.sdkModelId, sdkModelId);
        assert.equal(p.data.profile.family, family);
        assert.equal(p.raw.source.targetUserId, "fixture-owner");
        const r = await d.getEcg();
        assert.equal(r.status, "ok");
        assert.ok(r.raw.frame.raw instanceof Uint8Array);
        assert.equal(r.raw.source.targetUserId, "fixture-owner");
        assert.equal(r.raw.clockBasis, "host-receipt");
        assert.ok(
          (family === "er1" || family === "er2"
            ? r.data.ecg.values
            : r.data.ecg.decoded.values) instanceof Int16Array,
        );
        const hr = await d.getHeartRate();
        assert.ok(hr.data.heartRate.values instanceof Uint16Array);
        assert.equal(hr.raw.index, 1);
        if (family === "er3" || family === "lepod") {
          assert.ok(
            (await d.getTemperature()).data.temperature.rawValues instanceof
              Uint16Array,
          );
          assert.ok(
            (await d.getOxygenSaturation()).data.oxygenSaturation
              .values instanceof Uint8Array,
          );
        }
      }
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
