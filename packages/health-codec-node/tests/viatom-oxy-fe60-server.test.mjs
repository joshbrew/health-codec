import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "FE60 concrete model/radio and raw optical words survive authenticated separate-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy-fe60-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ring"],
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
      const d = await client.start("ring"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.model, "O2R WAVE");
      assert.equal(p.sdkModelId, 222);
      assert.equal(p.profile, "oxy-classic-fe60-sdk139");
      assert.equal(p.radio, "fe60");
      assert.equal(p.sdkTransportType, 1);
      assert.equal(p.gatt.service, "0000fe60-0000-1000-8000-00805f9b34fb");
      assert.equal(p.expectedInfo.SoftwareVer, "test");
      const r = await d.getPpg();
      assert.equal(r.data.ppg.kind, "samples");
      assert.ok(r.data.ppg.infrared instanceof Uint32Array);
      assert.ok(r.data.ppg.redSdkSigned instanceof Int32Array);
      assert.ok(r.data.ppg.motion instanceof Uint8Array);
      assert.deepEqual([...r.data.ppg.infrared], [4294967295, 156]);
      assert.deepEqual([...r.data.ppg.redSdkSigned], [-2147483648, 246]);
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.clockBasis, "host-receipt");
      assert.ok(
        (await d.getHeartRate()).data.heartRate.values instanceof Uint16Array,
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
