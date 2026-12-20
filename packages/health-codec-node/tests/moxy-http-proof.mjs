import assert from "node:assert/strict";
import net from "node:net";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveMoxyHttp() {
  const frame = Uint8Array.of(
      33,
      49,
      65,
      64,
      66,
      64,
      67,
      64,
      68,
      64,
      69,
      72,
      67,
      79,
      78,
      75,
      67,
      74,
      13,
      10,
    ),
    sockets = new Set();
  let writes = 0,
    host,
    client,
    session;
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    socket.on("data", (b) => {
      writes += b.length;
    });
    const other = new Uint8Array(frame);
    other[2] = 66;
    socket.write(other.subarray(0, 7));
    setTimeout(() => {
      if (!socket.destroyed)
        socket.write(Buffer.concat([other.subarray(7), frame, frame]));
    }, 5);
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const moduleUrl = new URL("./moxy-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("port", String(server.address().port));
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "synthetic-owner",
      deviceIds: ["muscle"],
      sockets: false,
      allowedOrigins: [],
    });
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "list" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    session = await client.start("muscle", {
      source: { targetUserId: "remote-other-user" },
      channel: 15,
      host: "example.com",
    });
    const r = await session.getNirs();
    assert.equal(r.status, "ok");
    assert.equal(r.data.nirs.thb.raw, 901);
    assert.equal(r.data.nirs.smo2.raw, 654);
    assert.equal(r.raw.receivedPacketIndex, 1);
    assert.equal(r.raw.packet.channel, 1);
    assert.equal(r.raw.source.targetUserId, "synthetic-owner");
    assert.equal(r.raw.source.deviceId, "host-configured-converter");
    assert.equal(r.raw.source.transport, "tcp");
    assert.equal(r.raw.clock, "host-receipt-no-device-clock");
    assert.ok(r.raw.packet.raw instanceof Uint8Array);
    assert.deepEqual(r.raw.packet.raw, frame);
    assert.equal((await session.getPpg()).status, "unsupported");
    await assert.rejects(
      session.command("setRadio", { enabled: true }),
      (e) => e.code === "forbidden",
    );
    const second = await session.getNirs();
    assert.equal(second.raw.receivedPacketIndex, 2);
    await session.disconnect();
    session = undefined;
    await client.close();
    client = undefined;
    assert.equal((await host.stats()).pending, 0);
    const closed = await host.close();
    host = undefined;
    assert.equal(closed.forced, false);
    assert.equal(writes, 0);
    return {
      authenticatedWorkerHttp: true,
      actualTcp: true,
      hostSetupAndOwnerPinned: true,
      typedRawPages: true,
      hostReceiptClock: true,
      unsupportedPpg: true,
      unregisteredControlForbidden: true,
      deviceWriteBytes: writes,
      cleanWorkerClose: true,
      physicalHardware: false,
    };
  } finally {
    await session?.disconnect().catch(() => {});
    await client?.close().catch(() => {});
    await host?.close();
    for (const socket of sockets) socket.destroy();
    await new Promise((r) => server.close(r));
  }
}
