import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "LEM1 readonly queried profile and unsolicited full settings/opaque frames retain typed raw fields and ownership across authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./fixtures/viatom-lem-server.mjs", import.meta.url),
        ownerId: "fixture-owner",
        deviceIds: ["massager"],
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
      const d = await client.start("massager"),
        p = await d.getProfile();
      assert.equal(p.data.profile.sdkModelId, 27);
      assert.equal(p.data.profile.model, "LEM1");
      assert.equal(p.data.profile.info.massageMode, "automatic");
      assert.equal(p.data.profile.info.configuredMinutes, 5);
      assert.equal(p.data.profile.mode, "readonly-passive-setup");
      assert.equal(p.data.profile.nativeSensorWaveforms, false);
      assert.equal(p.raw.frame.command, 129);
      assert.deepEqual(
        p.raw.frame.headerReservedRaw,
        Uint8Array.of(18, 52, 86),
      );
      const e = (await d.getEvents()).raw;
      assert.equal(e.data.kind, "info");
      assert.equal(e.data.batteryRaw, 255);
      assert.equal(e.data.heatMode, false);
      assert.equal(e.data.heatModeRaw, 255);
      assert.equal(e.data.configuredMinutes, null);
      assert.equal(e.data.massageMode, null);
      assert.equal(e.source.targetUserId, "fixture-owner");
      assert.equal(e.source.connectionId, "lem-fixture");
      assert.deepEqual(e.frame.trailerRaw, Uint8Array.of(165, 0));
      assert.deepEqual(e.data.extensions, Uint8Array.of(165));
      const setting = (await d.getEvents()).raw.data;
      assert.equal(setting.field, "heatMode");
      assert.equal(setting.valueRaw, 255);
      assert.equal(setting.value, false);
      assert.deepEqual(setting.extensions, Uint8Array.of(42));
      assert.equal((await d.getEvents()).raw.data.reason, "short-info");
      assert.equal(
        (await d.getEvents()).raw.data.reason,
        "device-switch-unparsed",
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
