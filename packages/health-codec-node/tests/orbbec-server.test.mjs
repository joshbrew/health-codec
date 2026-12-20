import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
for (const family of ["v2", "v1"])
  test(
    `Orbbec ${family} actual worker/authenticated HTTP preserves native clocks,unknown stride,padded and metadata bytes while setup stays pinned`,
    { timeout: 15000 },
    async () => {
      let host, client;
      const previous = process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY;
      process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY = family;
      try {
        host = await startHealthDemoWorker({
          moduleUrl: new URL("./orbbec-server-fixture.mjs", import.meta.url),
          ownerId: "owner",
          deviceIds: ["camera"],
          allowedOrigins: [],
          sockets: false,
        });
        client = await connectHealthServer(host.url, { token: host.token });
        const d = await client.start("camera", {
          sdk: "v1",
          serial: "other",
          pythonExecutable: "untrusted",
          streams: [],
          networkDevices: true,
          network: { address: "untrusted", port: 0 },
          recording: { directory: "untrusted", fileName: "remote.bag" },
          writableProperties: [{ propertyId: 10, kind: "bool" }],
        });
        const p = await d.getProfile();
        assert.equal(p.data.profile.device.serial, "FIX-http");
        assert.equal(p.data.profile.sdk, family);
        if (family === "v1") assert.equal(p.data.profile.wrapperVersion, null);
        const r = await d.getImaging();
        assert.equal(r.status, "ok");
        const f = r.data.imaging.records[0];
        assert.equal(f.strideBytes, null);
        if (family === "v1") assert.equal(f.pixelType, null);
        assert.equal(f.bytes, r.raw.records[1].bytes);
        assert.equal(f.deviceTimestampUs, 9223372036854775810n);
        assert.equal(f.metadata[0].value, -9223372036854775808n);
        assert.deepEqual([...f.rawMetadata], [255, 0, 1, 2]);
        assert.deepEqual(
          [...f.bytes],
          [0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253],
        );
        await d.disconnect();
      } finally {
        await client?.close();
        await host?.close();
        if (previous === undefined)
          delete process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY;
        else process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY = previous;
      }
    },
  );
