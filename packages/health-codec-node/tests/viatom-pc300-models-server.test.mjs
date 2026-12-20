import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "all five additional PC300 BLE model identities,native ECG/oxygen/glucose and source routing survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pc300-models-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ble", "cmi", "pc", "qc", "dual"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const [key, model, id] of [
        ["ble", "PC-200-BLE", 104],
        ["cmi", "CMI_PC303", 122],
        ["pc", "PC-200", 186],
        ["qc", "QC-200", 187],
        ["dual", "DUAL-SPP", 191],
      ]) {
        const d = await client.start(key),
          profile = (await d.getProfile()).data.profile;
        assert.equal(profile.model, model);
        assert.equal(profile.sdkModelId, id);
        assert.equal(profile.automaticMeasurementStart, false);
        assert.equal(profile.classicSpp, undefined);
        const e = await d.getEcg();
        assert.ok(e.data.ecg.values instanceof Float32Array);
        assert.ok(e.data.ecg.sourceWords instanceof Uint16Array);
        assert.equal(e.data.ecg.values.length, 25);
        assert.equal(e.raw.source.targetUserId, "fixture-owner");
        assert.equal(e.raw.source.connectionId, `fixture:${model}`);
        assert.equal(
          (await d.getOxygenSaturation()).data.oxygenSaturation.parameters
            .pulseRate,
          65535,
        );
        assert.equal((await d.getGlucose()).data.glucose.value, 12.3);
      }
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
