import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "BPM188 live and complete native two-bank history retain selected-user raw results across worker/authenticated HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-bpm188-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "history"],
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
      const live = await client.start("live");
      assert.equal(
        (await live.getProfile()).data.profile.identity,
        "selected-link-and-firmware-only",
      );
      assert.equal((await live.getPressure()).data.pressure.pressureRaw, 123);
      const r = await live.getBloodPressure();
      assert.equal(r.data.bloodPressure.systolicRaw, 511);
      assert.equal(r.raw.data.record.deviceUserIdRaw, 1);
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.deepEqual(
        [...(await live.getHeartRate()).data.heartRate.values],
        [77],
      );
      assert.equal((await live.getEvents()).raw.data.state, "standby");
      const history = await client.start("history"),
        profile = (await history.getProfile()).data.profile;
      assert.equal(profile.complete, true);
      assert.equal(profile.selectedRecords, 2);
      assert.equal("bankEnds" in profile, false);
      const row = await history.getBloodPressure();
      assert.equal(row.data.bloodPressure.records[0].storeId, 65535);
      assert.equal(row.raw.block.records[0].data.record.deviceUserIdRaw, 1);
      assert.equal(row.raw.metadata.selectedDeviceUserId, 1);
      assert.deepEqual(
        [...(await history.getHeartRate()).data.heartRate.values],
        [83],
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
