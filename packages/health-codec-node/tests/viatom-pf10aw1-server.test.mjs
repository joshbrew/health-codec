import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "PF10AW1 A5 live and native finite recording acquisition survive a separate worker/authenticated HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pf10aw1-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ox", "stored"],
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
      const d = await client.start("ox"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.model, "PF-10BWS");
      assert.equal(p.infoResponse.family, "pf10aw1");
      const hr = await d.getHeartRate();
      assert.deepEqual([...hr.data.heartRate.values], [255]);
      assert.ok(hr.data.heartRate.values instanceof Uint8Array);
      assert.ok(hr.raw.frame.raw instanceof Uint8Array);
      const w = await d.getPpg();
      assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 0, 1, 127]);
      assert.equal(w.data.ppg.sampleRateHz, null);
      const e = await d.getEvents();
      assert.equal(e.raw.data.parameter1, 65535);
      const f = await client.start("stored"),
        profile = (await f.getProfile()).data.profile;
      assert.equal(profile.checksumRaw, 0xffffffff);
      assert.equal(profile.startSecondsRaw, 0xf1234567);
      const o = await f.getOxygenSaturation();
      assert.deepEqual([...o.data.oxygenSaturation.values], [98, 0, 255]);
      assert.deepEqual([...o.raw.block.pulseRate], [70, 255, 0]);
      assert.ok(o.raw.block.raw instanceof Uint8Array);
      assert.equal(o.raw.source.targetUserId, "fixture-owner");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
