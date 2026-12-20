import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "PC66 selected native family/identity and full typed sensor data survive a worker/authenticated HTTP session",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pc66-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["oximeter"],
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
      const d = await client.start("oximeter"),
        profile = (await d.getProfile()).data.profile;
      assert.equal(profile.profile, "pc66-sdk139");
      assert.equal(profile.model, "PC66B-VE");
      assert.equal(profile.serialResponse.family, "pc66");
      const oxygen = await d.getOxygenSaturation();
      assert.equal(oxygen.data.oxygenSaturation.parameters.pulseRate, 65535);
      assert.ok(oxygen.data.oxygenSaturation.values instanceof Uint8Array);
      assert.ok(oxygen.raw.frame.raw instanceof Uint8Array);
      assert.equal(oxygen.raw.frame.family, "pc66");
      const hr = await d.getHeartRate();
      assert.deepEqual([...hr.data.heartRate.values], [79]);
      assert.ok(hr.data.heartRate.values instanceof Uint16Array);
      const w = await d.getPpg();
      assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 127, 0, 3]);
      assert.deepEqual([...w.data.ppg.samples], [127, 0, 127, 0, 3]);
      assert.equal(w.data.ppg.continuity, "not-established");
      const e = await d.getEvents();
      assert.equal(e.raw.data.mode, "menu");
      assert.equal(e.raw.kind, "pc66-data");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
