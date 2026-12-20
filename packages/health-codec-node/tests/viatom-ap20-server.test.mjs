import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "AP20 four feeds and native metadata preserve typed arrays,ownership and separate nasal clocks through authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-ap20-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ap"],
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
      const d = await client.start("ap"),
        profile = (await d.getProfile()).data.profile;
      assert.equal(profile.model, "AP-20-WPS");
      assert.equal(profile.sdkModelId, 100);
      assert.equal(profile.automaticPolling, false);
      assert.ok(profile.infoResponse.payload instanceof Uint8Array);
      const o = await d.getOxygenSaturation();
      assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
      assert.equal(o.raw.source.targetUserId, "fixture-owner");
      assert.equal(o.raw.clockBasis, "host-receipt");
      const p = (await d.getPpg()).data.ppg;
      assert.ok(p.samples instanceof Uint8Array);
      assert.deepEqual([...p.sourceSamples], [255, 128, 0, 127, 1]);
      assert.equal(p.startIndex, 0);
      const r = (await d.getRespiration()).data.respiration;
      assert.equal(r.kind, "breath-parameters");
      assert.equal(r.respirationRate, 18);
      assert.equal(r.noBreathing, true);
      const w = (await d.getRespiration()).data.respiration;
      assert.equal(w.kind, "breath-wave");
      assert.equal(w.flowRaw, 65535);
      assert.equal(w.snoreRaw, 32768);
      assert.ok(w.flowBytes instanceof Uint8Array);
      assert.deepEqual([...w.extensions], [165]);
      assert.equal(w.startIndex, 0);
      assert.equal(w.continuity, "not-established");
      const e = await d.getEvents();
      assert.equal(e.raw.data.kind, "opaque");
      assert.equal(e.data.events.data.events[0].code.value, 0x2d63);
      assert.ok(e.raw.frame.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
