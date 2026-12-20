import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "isolated BP2W live/stored native profiles survive separate worker and authenticated HTTP without vendor backend",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-bp2w-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "stored"],
        allowedOrigins: [],
        sockets: false,
      });
      const denied = await fetch(host.url, {
        method: "POST",
        body: encodeHealthWire({ operation: "describe" }),
      });
      assert.equal(denied.status, 401);
      client = await connectHealthServer(host.url, { token: host.token });
      const live = await client.start("live");
      const profile = await live.getProfile();
      assert.equal(profile.data.profile.info.family, "bp2w");
      const ecg = await live.getEcg();
      assert.deepEqual([...ecg.data.ecg.values], [-32768, -1, 0, 1, 32767]);
      assert.equal(ecg.raw.data.profile, "bp2w-sdk139-rt");
      assert.equal(ecg.raw.frame.family, "bp2w");
      const stored = await client.start("stored");
      assert.deepEqual(
        [...(await stored.getEcg()).data.ecg.values],
        [-32768, -1, 0, 1, 32767],
      );
      assert.equal(
        (await stored.getHeartRate()).data.heartRate.values[0],
        65535,
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
