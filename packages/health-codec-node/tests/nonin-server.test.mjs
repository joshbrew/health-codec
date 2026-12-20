import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { readFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
const vectors = JSON.parse(
  await readFile(
    new URL(
      "../../health-codec/tests/fixtures/nonin-reference.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
test(
  "Nonin raw TCP → decoder in module worker → authenticated HTTP → common browser client preserves typed native data",
  { timeout: 15000 },
  async (t) => {
    const bytes = Uint8Array.from(
        vectors.packets.find((p) => p.format === 7).raw,
      ),
      sockets = new Set();
    const server = net.createServer((socket) => {
      sockets.add(socket);
      socket.on("error", () => {});
      socket.on("close", () => sockets.delete(socket));
      socket.write(bytes.subarray(0, 17));
      setTimeout(() => {
        if (!socket.destroyed)
          socket.write(Buffer.concat([bytes.subarray(17), bytes, bytes]));
      }, 5);
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    t.after(async () => {
      for (const socket of sockets) socket.destroy();
      await new Promise((resolve) => server.close(resolve));
    });
    const moduleUrl = new URL("./nonin-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("port", String(server.address().port));
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["pulse"],
      allowedOrigins: [],
      sockets: false,
    });
    t.after(() => host.close());
    const unauthorized = await fetch(host.url, {
      method: "POST",
      body: encodeHealthWire({ operation: "describe" }),
    });
    assert.equal(unauthorized.status, 401);
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(() => client.close());
    const pulse = await client.start("pulse"),
      ppg = await pulse.getPpg();
    assert.equal(ppg.status, "ok");
    assert.ok(ppg.data.ppg.samples instanceof Uint16Array);
    assert.deepEqual([...ppg.data.ppg.samples], vectors.packets[2].samples);
    assert.deepEqual(ppg.raw.packet.raw, bytes);
    assert.equal(ppg.raw.source.targetUserId, "fixture-owner");
    assert.equal(ppg.raw.clock, "host-receipt-no-device-clock");
    assert.equal(ppg.raw.packet.floating[7], 255);
    const hr = await pulse.getHeartRate();
    assert.equal(hr.status, "ok");
    assert.equal(hr.data.heartRate.standard4.value, 130);
    assert.equal(hr.data.heartRate.display4.missing, true);
    assert.equal(hr.raw.receivedPacketIndex, 1);
    const spo2 = await pulse.getOxygenSaturation();
    assert.equal(spo2.status, "ok");
    assert.equal(spo2.data.oxygenSaturation.standard4.value, 99);
    assert.equal(spo2.data.oxygenSaturation.beatToBeat.value, 127);
    await client.close();
    await host.close();
  },
);
