import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "Mentalab live typed acquisition and an explicitly granted native control use the existing authenticated worker HTTP API",
  { timeout: 15000 },
  async () => {
    const host = await startHealthDemoWorker({
      moduleUrl: new URL(
        "./mentalab-native-server-fixture.mjs",
        import.meta.url,
      ),
      ownerId: "fixture-owner",
      deviceIds: ["board"],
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
      const board = await client.start("board");
      const initial = await board.getEeg();
      assert.equal(initial.status, "ok");
      assert.equal(initial.raw.source.targetUserId, "fixture-owner");
      assert.equal(initial.raw.native.protocol, "ble");
      assert(initial.data.eeg.channels[0] instanceof Float64Array);
      assert(initial.raw.packet.data.wireCounts instanceof Int32Array);
      const receipt = await board.command("setSamplingRate", {
        sampleRateHz: 500,
      });
      assert.equal(receipt.status, "ok");
      assert.equal(receipt.data.opcode, 0xa1);
      assert.equal(receipt.data.status.data.status, 255);
      assert.equal(receipt.data.applied, "not-established");
      assert(receipt.data.bytes instanceof Uint8Array);
      const after = await board.getEeg();
      assert.equal(after.status, "ok");
      assert.equal(after.raw.packet.clock.ticks, 100000n);
      assert.equal(after.data.eeg.counts[1][0], -8388608);
      await assert.rejects(
        board.command("formatMemory", {}),
        (e) => e.code === "forbidden",
      );
      await board.disconnect();
    } finally {
      await client?.close();
      await host.close();
    }
  },
);
