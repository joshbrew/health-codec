import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "PF/POD selected model and raw/normalized sensor data survive a separate worker/authenticated HTTP session",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pf-pod-server.mjs",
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
        p = (await d.getProfile()).data.profile;
      assert.equal(p.profile, "pf-pod-sdk139");
      assert.equal(p.model, "PF-10AW1");
      assert.equal(p.serialResponse.family, "pf-pod");
      const o = await d.getOxygenSaturation();
      assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
      assert.ok(o.data.oxygenSaturation.values instanceof Uint8Array);
      assert.ok(o.raw.frame.raw instanceof Uint8Array);
      assert.equal(o.raw.frame.family, "pf-pod");
      const h = await d.getHeartRate();
      assert.deepEqual([...h.data.heartRate.values], [79]);
      assert.ok(h.data.heartRate.values instanceof Uint16Array);
      const w = await d.getPpg();
      assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 127, 0, 3]);
      assert.deepEqual([...w.data.ppg.samples], [127, 0, 127, 0, 3]);
      assert.deepEqual([...w.data.ppg.highBits], [1, 1, 0, 0, 0]);
      const e = await d.getEvents();
      assert.equal(e.raw.data.mode, "menu");
      assert.equal(e.raw.kind, "pf-pod-data");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
