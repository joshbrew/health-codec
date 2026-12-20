import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "PC300 ECG/raw counts,BP/OXY/PPG/glucose/temperature/analytes and explicit owner settings survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pc300-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "controls"],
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
      const live = await client.start("live"),
        profile = (await live.getProfile()).data.profile;
      assert.equal(profile.model, "GM_300SNT-BLE");
      assert.equal(profile.sdkModelId, 128);
      assert.equal(profile.info.softwareVersion, "10.11.12.13");
      assert.equal(profile.automaticMeasurementStart, false);
      const ecg = await live.getEcg();
      assert.ok(ecg.data.ecg.values instanceof Float32Array);
      assert.ok(ecg.data.ecg.sourceWords instanceof Uint16Array);
      assert.ok(ecg.data.ecg.centeredCounts instanceof Int16Array);
      assert.equal(ecg.data.ecg.values.length, 25);
      assert.equal(ecg.raw.source.targetUserId, "fixture-owner");
      assert.equal(ecg.raw.clockBasis, "host-receipt");
      assert.equal(
        (await live.getBloodPressure()).data.bloodPressure.systolicRaw,
        32767,
      );
      assert.equal(
        (await live.getOxygenSaturation()).data.oxygenSaturation.parameters
          .pulseRate,
        65535,
      );
      assert.equal((await live.getPpg()).data.ppg.samples.length, 7);
      const glucose = (await live.getGlucose()).data.glucose;
      assert.equal(glucose.value, 12.3);
      assert.equal(glucose.unit, "mmol/L");
      assert.equal(
        (await live.getTemperature()).data.temperature.valueCelsius,
        37,
      );
      assert.equal((await live.getEvents()).raw.data.analyte, "cholesterol");
      const controls = await client.start("controls"),
        r = (await controls.getProfile()).data.profile;
      assert.equal(r.bp.data.mode, "child");
      assert.equal(r.temp.data.unit, "°F");
      assert.equal(r.set.data.control, "temperature-mode");
      assert.equal(r.start.data.control, "ecg");
      assert.equal(r.stop.data.selectorRaw, 2);
      assert.ok(r.stop.frame.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
