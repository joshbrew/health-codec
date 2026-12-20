import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "LP live,LP56 and selected-user indexes survive a separate worker and authenticated HTTP with typed arrays/raw/UID boundary",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-lpbp2w-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "stored", "index"],
        allowedOrigins: [],
        sockets: false,
      });
      const denied = await fetch(host.url, {
        method: "POST",
        body: encodeHealthWire({ operation: "describe" }),
      });
      assert.equal(denied.status, 401);
      client = await connectHealthServer(host.url, { token: host.token });
      const live = await client.start("live"),
        wave = await live.getEcg();
      assert.equal(wave.raw.data.profile, "lpbp2w-sdk139-rt");
      assert.equal(wave.raw.frame.family, "lpbp2w");
      assert.deepEqual([...wave.data.ecg.values], [-32768, -1, 0, 1, 32767]);
      const stored = await client.start("stored");
      assert.equal(
        (await stored.getProfile()).data.profile.summary.uid,
        0xfedcba98,
      );
      assert.equal(
        (await stored.getHeartRate()).data.heartRate.values[0],
        65535,
      );
      assert.deepEqual(
        [...(await stored.getEcg()).data.ecg.values],
        [-32768, -1, 0, 1, 32767],
      );
      const index = await client.start("index");
      const r = await index.getBloodPressure();
      assert.equal(r.data.bloodPressure.records.length, 1);
      assert.equal(r.data.bloodPressure.records[0].uid, 123);
      assert.equal(r.raw.block.records[0].uid, 123);
      assert.equal("raw" in r.raw.metadata, false);
      assert.equal(r.raw.metadata.expectedUid, 123);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
