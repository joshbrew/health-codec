import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "explicit plaintext readonly ventilator queries/passive raw waves/events/errors preserve model/source/typed arrays over authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-ventilator-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["vent", "summary"],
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
      const d = await client.start("vent");
      assert.equal((await d.getProfile()).data.profile.sdkModelId, 115);
      const access = (await d.getProfile()).data.profile.security;
      assert.equal(access.encryptedSession.status, "requires-session-contract");
      assert.equal(access.encryptedSession.implemented, false);
      assert.equal(access.nativeHandshake, false);
      assert.equal(access.unknownConnectionOptions, "rejected-before-io");
      assert.equal(access.encryptedSession.requirements.length, 6);
      const r = await d.getRespiration();
      assert.equal(r.data.respiration.values.pressure, 12.3);
      assert.equal(r.data.respiration.sdkValues.pressure, Math.fround(12.3));
      assert.equal(r.data.respiration.pressureUnit, "device-setting-required");
      assert.ok(r.data.respiration.words instanceof Uint16Array);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.source.connectionId, "ventilator-fixture");
      assert.deepEqual(
        (await d.getHeartRate()).data.heartRate.values,
        Uint16Array.of(76),
      );
      assert.deepEqual(
        (await d.getOxygenSaturation()).data.oxygenSaturation.values,
        Uint16Array.of(98),
      );
      const wave = (await d.getEvents()).raw.data;
      assert.deepEqual(wave.pressureRaw, Int16Array.of(-32768, 32767));
      assert.deepEqual(wave.pressureSdk, Float32Array.of(-3276.8, 3276.7));
      assert.deepEqual(wave.flowRaw, Int16Array.of(-123, 123));
      assert.deepEqual(wave.volumeRaw, Uint16Array.of(65535, 0));
      assert.equal(wave.sampleRateHz, null);
      const event = (await d.getEvents()).raw.data;
      assert.equal(event.deviceTimestampRaw, 4294967295);
      assert.equal(event.eventIdRaw, 4660);
      assert.equal(event.alarmRaw, 255);
      assert.equal(event.alarm, false);
      const error = (await d.getEvents()).raw.data;
      assert.equal(error.kind, "response-error");
      assert.equal(error.packageTypeRaw, 9);
      const records = [];
      for (let i = 0; i < 6; i++) {
        const r = await d.getEvents();
        assert.equal(r.raw.source.targetUserId, "fixture-owner");
        assert.ok(r.raw.data.raw instanceof Uint8Array);
        records.push(r.raw.data);
      }
      assert.deepEqual(
        records.map((r) => r.kind),
        [
          "version-info",
          "system-setting",
          "measure-setting",
          "ventilation-setting",
          "warning-setting",
          "info",
        ],
      );
      assert.equal(records[0].algorithmVersion, "16.15.14.13");
      assert.equal(records[1].pressureUnit, "hPa");
      assert.equal(records[2].pressureReduce.iprRaw, 7);
      assert.equal(records[3].values.inhaleDurationMax, 4.5);
      assert.equal(records[3].sdkValues.inhaleDurationMin, Math.fround(6.7));
      assert.equal(records[4].tidalVolumeLowRaw, 65535);
      assert.equal(records[5].serial.value, "SN1");
      assert.equal(records[5].sdkProtocolVersion, "4294967295.4294967168");
      assert.equal(records[5].calendar.year, 2024);
      assert.ok(records[5].serial.raw instanceof Uint8Array);
      assert.equal(
        (await d.getProfile()).data.profile.pressureUnit,
        "device-setting-required",
      );
      const stored = await client.start("summary"),
        r2 = await stored.getRespiration();
      assert.equal(r2.raw.source.targetUserId, "fixture-owner");
      const stat = r2.data.respiration;
      assert.ok(stat.metrics.pressure.raw instanceof Uint32Array);
      assert.ok(stat.metrics.pressure.values instanceof Float64Array);
      assert.ok(stat.metrics.pressure.sdkValues instanceof Float32Array);
      assert.ok(stat.metrics.hr.sdkValues instanceof Int32Array);
      assert.equal(stat.summary.usageDays, 4294967295);
      assert.equal(stat.sdkSummary.usageDays, -1);
      assert.deepEqual(stat.extensions, Uint8Array.of(167, 168, 169));
      const hr = (await stored.getHeartRate()).data.heartRate;
      assert.equal(hr.representation, "aggregate-report-slot");
      assert.equal(hr.clockBasis, "aggregate-no-timeline");
      assert.deepEqual(hr.values, Float64Array.of(16777219));
      assert.equal(
        (await stored.getOxygenSaturation()).data.oxygenSaturation.metric
          .reportIndex,
        0,
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
