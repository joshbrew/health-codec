import { test } from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "owned raw serial frames traverse worker HTTP with source attribution,typed bytes and original receipt clock",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./mindray-a-series-serial-server-fixture.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: ["feed"],
        resourceKeys: { feed: "one-authorized-serial-resource" },
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const feed = await client.start("feed"),
        a = await feed.getEvents(),
        b = await feed.getEvents();
      assert.equal(a.status, "ok");
      assert.equal(a.data.events.report.kind, "serial");
      assert.ok(a.raw.report.frame.raw instanceof Uint8Array);
      assert.equal(
        new TextDecoder().decode(b.raw.report.frame.payload),
        "opaque-two\r",
      );
      assert.equal(b.raw.native.receivedPacketIndex, 1);
      assert.equal(b.raw.native.receivedTimeMs, 12345);
      assert.equal(b.raw.native.source.targetUserId, "synthetic-owner");
      assert.equal((await feed.getPressure()).status, "unsupported");
      await feed.disconnect();
    } finally {
      await client?.close();
      const close = await host?.close();
      if (close) assert.equal(close.forced, false);
    }
  },
);
