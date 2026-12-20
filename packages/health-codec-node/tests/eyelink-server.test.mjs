import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "EyeLink worker/authenticated HTTP uses host-pinned setup and canonical raw/nonfinite/int64/owner data",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./eyelink-server-fixture.mjs", import.meta.url),
        ownerId: "owner",
        deviceIds: ["eyes"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("eyes", {
        address: "10.99.0.99",
        pythonExecutable: "untrusted",
        recording: "external",
      });
      const profile = await d.getProfile();
      assert.equal(profile.status, "ok");
      assert.equal(profile.data.profile.address, "10.99.0.26");
      assert.equal(profile.data.profile.pupilUnit, "unknown");
      const r = await d.getGaze();
      assert.equal(r.status, "ok");
      assert.equal(r.data.gaze.records[0].data.getTime, 9223372036854775807n);
      assert.ok(
        Number.isNaN(r.data.gaze.records[0].data.getLeftEye.getPupilSize),
      );
      assert.ok(
        Object.is(r.data.gaze.records[0].data.getLeftEye.getGaze[0], -0),
      );
      assert.equal(r.raw.records[2].kind, "lost");
      assert.equal(r.raw.records[1].data.getText, "native\u0000message");
      assert.equal(r.raw.source.targetUserId, "owner");
      await d.disconnect();
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
