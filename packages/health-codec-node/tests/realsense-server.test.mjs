import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "RealSense worker/authenticated HTTP retains padded bytes/int64 and ignores remote serial/runtime/stream substitution",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./realsense-server-fixture.mjs", import.meta.url),
        ownerId: "owner",
        deviceIds: ["camera"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("camera", {
        serial: "OTHER",
        pythonExecutable: "untrusted",
        streams: [],
        writableOptions: [{ sensorIndex: 0, optionId: 0 }],
        recording: {
          directory: "untrusted",
          fileName: "remote.bag",
          container: "ros1-bag",
        },
        playback: { path: "untrusted" },
      });
      const p = await d.getProfile();
      assert.equal(p.data.profile.serial, "FIX-http");
      const r = await d.getImaging();
      assert.equal(r.status, "ok");
      assert.deepEqual(
        r.data.imaging.records[0].bytes,
        Uint8Array.of(0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253),
      );
      assert.equal(r.data.imaging.records[0].frameNumber, 9223372036854775809n);
      assert.equal(r.raw.source.targetUserId, "owner");
      assert.equal(r.raw.records[1].kind, "notification");
      await d.disconnect();
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);

test(
  "full-HD padded frames cross actual authenticated worker HTTP with deduplicated raw/projected bytes",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./realsense-server-fixture.mjs", import.meta.url),
        ownerId: "owner",
        deviceIds: ["large"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("large", {});
      const r = await d.getImaging();
      assert.equal(r.status, "ok");
      const f = r.data.imaging.records[0];
      assert.equal(f.bytes.length, 4216320);
      assert.equal(f.bytes, r.raw.records[0].bytes);
      assert.equal(f.bytes[3840], 250);
      assert.equal(f.bytes.at(-1), 250);
      await d.disconnect();
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
