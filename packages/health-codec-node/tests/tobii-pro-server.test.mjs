import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "Tobii Pro acquisition worker/HTTP preserves native dictionaries,int64,invalid data,GIF bytes,owner and cleanup",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./tobii-pro-server-fixture.mjs", import.meta.url),
        ownerId: "owner",
        deviceIds: ["eyes"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("eyes"),
        p = await d.getProfile();
      assert.equal(p.status, "ok");
      assert.equal(p.data.profile.serial_number, "FIX-http");
      assert.deepEqual(p.data.profile.controlPolicy, []);
      const gaze = await d.getGaze();
      assert.equal(gaze.status, "ok");
      assert.equal(gaze.raw.source.targetUserId, "owner");
      assert.equal(
        gaze.data.gaze.records[0].data.device_time_stamp,
        9223372036854775807n,
      );
      assert(Number.isNaN(gaze.data.gaze.records[0].data.right_pupil_diameter));
      assert(
        Object.is(
          gaze.data.gaze.records[0].data.left_gaze_point_on_display_area[0],
          -0,
        ),
      );
      const video = await d.getVideo();
      assert.equal(video.status, "ok");
      assert.deepEqual(
        video.data.video.records[0].data.image_data,
        Uint8Array.of(71, 73, 70, 56, 57, 97, 0, 255),
      );
      const events = await d.getEvents();
      assert.equal(events.status, "ok");
      assert.equal(events.data.events.stream, "externalSignal");
      await d.disconnect();
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
test(
  "HTTP setup cannot grant Tobii writes or replace selected serial/runtime;valid setup retains host-owned policy",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./tobii-pro-server-fixture.mjs", import.meta.url),
        ownerId: "owner",
        deviceIds: ["eyes"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("eyes", {
        controls: ["calibration", "licenses"],
        serial: "OTHER",
        pythonExecutable: "untrusted",
      });
      const r = await d.getProfile();
      assert.equal(r.status, "ok");
      assert.equal(r.data.profile.serial_number, "FIX-http");
      assert.deepEqual(r.data.profile.controlPolicy, []);
      await d.disconnect();
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
