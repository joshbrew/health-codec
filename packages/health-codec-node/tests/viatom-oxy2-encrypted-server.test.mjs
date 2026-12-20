import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "real lazy Node cipher interoperates with encrypted OxyII feeds and typed raw/security metadata through authenticated worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy2-encrypted-server.mjs",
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
        m = (await d.getProfile()).data.profile;
      assert.equal(m.model, "SHQO2Pro");
      assert.equal(m.sdkModelId, 180);
      assert.equal(m.profile, "oxy2-automatic-sdk139-key-reply");
      assert.equal(m.security.cipher, "aes-128-ecb-pkcs7");
      assert.equal(m.security.auth, "key-reply-observed");
      assert.equal(m.lastAcknowledgedMask, 15);
      assert.ok(m.infoResponse.decodedPayload instanceof Uint8Array);
      assert.notDeepEqual(
        m.infoResponse.payload,
        m.infoResponse.decodedPayload,
      );
      const h = await d.getHeartRate();
      assert.ok(h.data.heartRate.values instanceof Uint16Array);
      assert.equal(h.data.heartRate.values[0], 65535);
      assert.equal(h.raw.frame.cipher, "aes-128-ecb-pkcs7");
      assert.equal(h.raw.source.targetUserId, "fixture-owner");
      const s = await d.getSleep();
      assert.equal(s.data.sleep.startTimestampRaw, 2147483648);
      const p = await d.getPpg();
      assert.ok(p.data.ppg.infrared instanceof Uint32Array);
      assert.ok(p.data.ppg.redSdkSigned instanceof Int32Array);
      assert.equal(p.data.ppg.redSdkSigned[0], -2147483648);
      assert.ok(p.raw.frame.raw instanceof Uint8Array);
      assert.ok(p.raw.frame.decodedPayload instanceof Uint8Array);
      assert.notDeepEqual(p.raw.frame.payload, p.raw.frame.decodedPayload);
      assert.equal(p.raw.clockBasis, "host-receipt");
      const a = await d.getAccelerometer();
      assert.ok(a.data.accelerometer.x instanceof Int16Array);
      assert.deepEqual([...a.data.accelerometer.x], [-32768, 0]);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
