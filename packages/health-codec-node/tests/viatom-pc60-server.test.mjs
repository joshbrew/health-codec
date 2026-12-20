import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "PC60 live native fields,PPG source bytes and concrete common getters survive worker/authenticated HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pc60-server.mjs",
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
      const d = await client.start("oximeter");
      assert.equal((await d.getProfile()).data.profile.model, "PC-60FW");
      const oxygen = await d.getOxygenSaturation();
      assert.ok(oxygen.data.oxygenSaturation.values instanceof Uint8Array);
      assert.equal(oxygen.data.oxygenSaturation.parameters.pulseRate, 65535);
      assert.ok(oxygen.raw.frame.raw instanceof Uint8Array);
      const pulse = await d.getHeartRate();
      assert.deepEqual([...pulse.data.heartRate.values], [77]);
      assert.ok(pulse.data.heartRate.values instanceof Uint16Array);
      const w = await d.getPpg();
      assert.deepEqual([...w.data.ppg.sourceSamples], [0, 128, 255, 127, 3]);
      assert.deepEqual([...w.data.ppg.extensions], [165]);
      assert.equal(w.data.ppg.continuity, "not-established");
      const events = await d.getEvents();
      assert.equal(events.raw.data.mode, "menu");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
