import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
for (const family of ["v1", "v2"])
  test(
    `Orbbec ${family} full-HD padded frame survives the authenticated worker HTTP cap without another common byte copy`,
    { timeout: 20000 },
    async () => {
      const prior = process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY;
      process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY = family;
      let host, client;
      try {
        host = await startHealthDemoWorker({
          moduleUrl: new URL(
            "./orbbec-resources-server-fixture.mjs",
            import.meta.url,
          ),
          ownerId: "owner",
          deviceIds: ["camera"],
          allowedOrigins: [],
          sockets: false,
        });
        client = await connectHealthServer(host.url, { token: host.token });
        const d = await client.start("camera", {});
        const r = await d.getImaging();
        assert.equal(r.status, "ok");
        const f = r.data.imaging.records[0];
        assert.equal(f.bytes.length, (1920 * 2 + 64) * 1080);
        assert.equal(f.bytes, r.raw.records[0].bytes);
        assert.deepEqual(
          [...f.bytes.subarray(3838, 3843)],
          [16, 32, 250, 250, 250],
        );
        assert.equal(f.deviceTimestampUs, 9223372036854775810n);
        assert.equal((await d.getProfile()).data.profile.sdk, family);
        await d.disconnect();
      } finally {
        await client?.close();
        await host?.close();
        if (prior === undefined)
          delete process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY;
        else process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY = prior;
      }
    },
  );
