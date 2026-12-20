import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "BS1 native source fields, signed values, profile and arrays survive authenticated acquisition-worker HTTP; errors stay sanitized",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./fixtures/viatom-bs1-server.mjs", import.meta.url),
        ownerId: "fixture-owner",
        deviceIds: ["bs1", "short", "protected"],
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
      const d = await client.start("bs1");
      const profile = (await d.getProfile()).data.profile;
      assert.equal(profile.security.encryptedSession.implemented, false);
      assert.equal(
        profile.security.encryptedSession.status,
        "requires-session-contract",
      );
      assert.equal(
        profile.security.plaintextAssurance,
        "caller-selected-not-cryptographically-verified",
      );
      assert.equal(profile.sdkModelId, 185);
      assert.equal(profile.model, "BBSM BS1");
      assert.equal(profile.automaticClockSync, false);
      const r = await d.getRespiration();
      assert.equal(r.data.respiration.temperatureRaw, -123);
      assert.equal(r.data.respiration.startupRaw, 0x80000001);
      assert.equal(r.data.respiration.sdkStartup, -2147483647);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.source.connectionId, "bs1-fixture");
      assert.equal(r.raw.clockBasis, "host-receipt");
      assert.ok(r.raw.data.raw instanceof Uint8Array);
      const t = await d.getTemperature();
      assert.ok(t.data.temperature.values instanceof Float64Array);
      assert.deepEqual(t.data.temperature.values, Float64Array.of(-12.3));
      assert.equal(t.data.temperature.realtime.battery.millivoltsRaw, 65535);
      const rows = [];
      for (let i = 0; i < 5; i++) rows.push((await d.getEvents()).raw.data);
      assert.deepEqual(
        rows.map((r) => r.kind),
        ["config", "realtime", "info", "battery", "response-error"],
      );
      assert.equal(rows[0].lampWorkTime.mode, "off");
      assert.equal(rows[2].serial.value, "SN1");
      assert.ok(rows[2].serial.raw instanceof Uint8Array);
      assert.equal(rows[4].packageTypeRaw, 9);
      const bad = await client.start("short"),
        error = await bad.getRespiration();
      assert.equal(error.status, "source-error");
      assert.equal(JSON.stringify(error).includes("response"), false);
      assert.equal(JSON.stringify(error).includes("short-known-prefix"), false);
      const protectedDevice = await client.start("protected"),
        failure = await protectedDevice.getRespiration();
      assert.equal(failure.status, "source-error");
      assert.equal(failure.code, "access-required");
      assert.equal(JSON.stringify(failure).includes("SYNTHETIC"), false);
      assert.equal("response" in failure, false);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
