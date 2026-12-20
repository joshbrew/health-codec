import assert from "node:assert/strict";
import net from "node:net";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { createOpenLifuDecoder } from "health-codec/local/openlifu";
import {
  packet,
  float,
} from "../../health-codec/tests/openlifu-session-fixture.mjs";
export async function proveOpenLifuHttp() {
  const sockets = new Set(),
    commands = [];
  const server = net.createServer((socket) => {
    sockets.add(socket);
    const decoder = createOpenLifuDecoder({ maxPayloadBytes: 0 });
    socket.on("error", () => {});
    socket.on("close", () => {
      sockets.delete(socket);
      decoder.close();
    });
    socket.on("data", (bytes) => {
      try {
        decoder.feed(bytes, (request) => {
          commands.push([
            request.packetType,
            request.command,
            request.dataLength,
          ]);
          const p = packet(
            request.id,
            request.command,
            request.command === 2 ? Uint8Array.of(1, 2, 3) : float(31.125),
          );
          socket.write(p.subarray(0, 5));
          socket.write(p.subarray(5));
        });
      } catch {
        socket.destroy();
      }
    });
  });
  let host, client, session;
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const moduleUrl = new URL("./openlifu-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("port", String(server.address().port));
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "synthetic-owner",
      deviceIds: ["console"],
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
    session = await client.start("console", {
      component: "transmitter",
      source: { targetUserId: "other-user" },
      host: "example.com",
    });
    assert.equal(commands.length, 0);
    const r = await session.getTemperature();
    assert.equal(r.status, "ok");
    assert.equal(r.data.temperature.value, 31.125);
    assert.equal(r.data.temperature.sensor, "primary");
    assert.equal(r.raw.component, "console");
    assert.equal(r.raw.source.targetUserId, "synthetic-owner");
    assert.equal(r.raw.source.deviceId, "synthetic-openlifu-console");
    assert.equal(r.raw.request.command, 0x37);
    assert.ok(r.raw.request.raw instanceof Uint8Array);
    assert.ok(r.raw.observation.packet.raw instanceof Uint8Array);
    const version = await session.getProfile();
    assert.equal(version.status, "ok");
    assert.deepEqual(version.data.profile.triplet, [1, 2, 3]);
    assert.equal((await session.getPpg()).status, "unsupported");
    await assert.rejects(
      session.command("setVoltage", 200),
      (e) => e.code === "forbidden",
    );
    assert.deepEqual(commands, [
      [0xeb, 0x37, 0],
      [0xe2, 2, 0],
    ]);
    await session.disconnect();
    session = undefined;
    await client.close();
    client = undefined;
    assert.equal((await host.stats()).pending, 0);
    const closed = await host.close();
    host = undefined;
    assert.equal(closed.forced, false);
    return {
      authenticatedWorkerHttp: true,
      actualTcp: true,
      hostOwnerAndEndpointPinned: true,
      demandDrivenReadQueries: 2,
      typedRawPackets: true,
      unsupportedPpg: true,
      unregisteredControlForbidden: true,
      cleanWorkerClose: true,
      physicalHardware: false,
      nativeSerialHardware: false,
    };
  } finally {
    await session?.disconnect().catch(() => {});
    await client?.close().catch(() => {});
    await host?.close();
    for (const socket of sockets) socket.destroy();
    await new Promise((r) => server.close(r));
  }
}
