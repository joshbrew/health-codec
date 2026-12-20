import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "ECN explicit control ACK, four-byte status and queued06/08 typed data cross authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-ecn-stream-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ecn"],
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
      const d = await client.start("ecn"),
        profile = (await d.getProfile()).data.profile;
      assert.equal(profile.profile, "ecn-sdk139-stream");
      assert.equal(profile.startupState.raw.length, 4);
      assert.equal(profile.controls.realtime.control, "start-rt-data");
      assert.equal(profile.controls.realtime.frame.command, 1);
      assert.equal(
        profile.controls.realtime.acknowledgement,
        "native-status-1",
      );
      assert.ok(profile.controls.realtime.frame.raw instanceof Uint8Array);
      const ecg = await d.getEcg();
      assert.ok(ecg.data.ecg.values instanceof Uint8Array);
      assert.ok(ecg.data.ecg.sdkSignedValues instanceof Int8Array);
      assert.deepEqual(
        [...ecg.data.ecg.values],
        [0, 67, 134, 201, 12, 79, 146, 213],
      );
      assert.equal(ecg.raw.frame.command, 6);
      assert.equal(ecg.raw.frame.sequence, 255);
      assert.equal(ecg.raw.source.targetUserId, "fixture-owner");
      assert.equal(ecg.raw.clockBasis, "host-receipt");
      const activity = await d.getActivity();
      assert.equal(activity.raw.kind, "ecn-collect");
      assert.equal(activity.raw.frame.command, 8);
      assert.equal(activity.data.activity.durationRaw, 0x9234);
      assert.equal(activity.data.activity.durationUnit, null);
      assert.deepEqual((await d.getEvents()).data.events.diagnoses, [
        "reported-text",
      ]);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
