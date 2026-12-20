import assert from "node:assert/strict";
import net from "node:net";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyBrainProducts(vectors, format = "float32") {
  const v = vectors.find((v) => v.channels === 3),
    bytes = Uint8Array.from(v.raw),
    sockets = new Set();
  let receivedBytes = 0,
    connections = 0,
    host,
    client,
    board;
  const server = net.createServer((socket) => {
    connections++;
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("data", (b) => {
      receivedBytes += b.length;
    });
    socket.on("close", () => sockets.delete(socket));
    socket.write(bytes.subarray(0, 17));
    const timer = setTimeout(() => {
      if (!socket.destroyed) socket.write(bytes.subarray(17));
    }, 5);
    socket.once("close", () => clearTimeout(timer));
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const moduleUrl = new URL(
      "./brainproducts-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(server.address().port));
    moduleUrl.searchParams.set("format", format);
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["eeg"],
      allowedOrigins: [],
      sockets: false,
    });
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
    board = await client.start("eeg", {
      source: { targetUserId: "other-owner" },
      host: "192.0.2.1",
      port: 1,
      format: format === "float32" ? "int16" : "float32",
    });
    const stream = board.stream("eeg");
    const first = (await stream.next()).value;
    assert.equal(first.status, "ok");
    assert(
      first.data.eeg.samples instanceof
        (format === "int16" ? Int16Array : Float32Array),
    );
    assert.equal(first.data.eeg.format, format);
    assert.equal(first.data.eeg.nativeType, format === "int16" ? 2 : 4);
    assert.deepEqual([...first.data.eeg.samples], v.samples);
    assert.equal(
      first.data.eeg.metadata.channels[2].resolutionMicrovolts,
      3 / 8,
    );
    assert.equal(first.raw.source.targetUserId, "fixture-owner");
    assert.equal(first.raw.source.deviceId, "selected-recorder");
    assert.equal(first.raw.clock, "block-relative-no-utc");
    assert.equal(first.data.eeg.markers[1].points, 10);
    assert.deepEqual([...first.data.eeg.markers[1].raw.slice(-2)], [17, 34]);
    const firstRaw = first.raw.packet.raw,
      at = bytes.findIndex(
        (_, i) => i >= 24 && bytes[i] === 142 && bytes[i + 1] === 69,
      );
    assert.deepEqual(firstRaw, bytes.slice(at, at + firstRaw.length));
    await stream.return();
    const next = await board.getEeg();
    assert.equal(next.status, "ok");
    assert.equal(next.data.eeg.continuity.kind, "contiguous");
    assert.equal(next.data.eeg.blockNumber, 0);
    await board.disconnect();
    await board.start();
    const events = await board.getEvents();
    assert.equal(events.status, "ok");
    assert.equal(events.data.events.length, 2);
    assert.equal(events.data.events[1].clock.index, 6);
    assert.equal(events.data.events[1].clock.kind, "sample");
    assert.equal(events.data.events[1].channel, 2);
    assert.equal(events.raw.packet.markers[1].description, "R  2");
    await board.disconnect();
    assert.equal(receivedBytes, 0);
    assert.equal(connections, 2);
    return {
      workerHttp: true,
      actualTcp: true,
      format,
      nativeTypedWire: true,
      rawBytes: true,
      canonicalMarkers: true,
      nativeResolution: true,
      remoteCannotRetarget: true,
      sourceConnections: connections,
      sourceWrites: receivedBytes,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host?.close();
    for (const s of sockets) s.destroy();
    if (server.listening) await new Promise((r) => server.close(r));
  }
}
