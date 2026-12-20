import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "Mentalab raw recording/host cursor retain native typed signals,exact ticks and canonical events through authenticated worker HTTP",
  { timeout: 15000 },
  async () => {
    const host = await startHealthDemoWorker({
      moduleUrl: new URL("./mentalab-wire-server-fixture.mjs", import.meta.url),
      ownerId: "fixture-owner",
      deviceIds: ["recording", "host"],
      allowedOrigins: [],
      sockets: false,
    });
    let client;
    try {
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
      const recording = await client.start("recording");
      const r = await recording.getEeg();
      assert.equal(r.status, "ok");
      assert(r.data.eeg.channels[0] instanceof Float64Array);
      assert(r.raw.packet.data.wireCounts instanceof Int32Array);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.receivedTimeMs, null);
      assert.equal(r.raw.packet.clock.ticks, 100000n);
      assert.equal(r.raw.packet.data.counts[7][0], -8388608);
      assert.equal(r.raw.done, true);
      await recording.disconnect();
      const device = await client.start("host");
      const event = await device.getEvents();
      assert.equal(event.status, "ok");
      assert.equal(
        event.data.events.data.events[0].clock.value,
        18446744073709551615n,
      );
      assert.equal(event.data.events.data.events[0].code.value, 65535);
      assert.equal(event.raw.receivedTimeMs, 123.5);
      assert.equal(event.raw.done, false);
      assert.equal(event.raw.source.targetUserId, "fixture-owner");
      await device.disconnect();
    } finally {
      await client?.close();
      await host.close();
    }
  },
);
