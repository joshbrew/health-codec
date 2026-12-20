import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "VCOMIN SDK21 byte4 HR/raw first-byte/command,typed source records and passive profile cross authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-vcomin-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["meter"],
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
      const d = await client.start("meter"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.sdkModelId, 21);
      assert.equal(p.model, "VCOMIN");
      assert.equal(p.mode, "passive-zero-write");
      assert.equal(p.commonHeartRateSource, "hr2Raw");
      assert.equal(p.identity, "selected-link-no-native-identity");
      const h = await d.getHeartRate();
      assert.deepEqual(h.data.heartRate.values, Uint8Array.of(140));
      assert.equal(h.data.heartRate.sourceField, "hr2Raw");
      assert.equal(h.data.heartRate.unit, "native-hr-byte");
      assert.equal(h.raw.data.hr1Raw, 20);
      assert.equal(h.raw.data.command, 99);
      assert.equal(h.raw.source.targetUserId, "fixture-owner");
      assert.equal(h.raw.source.connectionId, "vcomin-fixture");
      assert.deepEqual(h.raw.frame.raw, Uint8Array.of(85, 170, 99, 20, 140));
      const e = (await d.getEvents()).raw;
      assert.equal(e.data.hr1Raw, 255);
      assert.equal(e.data.hr2Raw, 0);
      assert.equal(e.index, 1);
      assert.deepEqual(
        (await d.getHeartRate()).data.heartRate.values,
        Uint8Array.of(255),
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
