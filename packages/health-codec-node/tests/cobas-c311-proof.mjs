import assert from "node:assert/strict";
import { createServer } from "node:net";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { cobasC311Results } from "health-codec/clinical/cobas-c311";
/** Same synthetic proof for workspace tests and isolated offline archive installation. */
export async function verifyCobasC311(fixture) {
  const sockets = new Set(),
    writes = [];
  let host,
    client,
    group = 0,
    index = -1;
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    socket.on("data", (bytes) => {
      for (const byte of bytes) {
        writes.push(byte);
        if (byte !== 6) {
          socket.destroy(new Error("Unexpected analyzer write"));
          return;
        }
        index++;
        const message = fixture.messages[group];
        if (index < message.frames.length) {
          const frame = Buffer.from(message.frames[index]);
          socket.write(frame.subarray(0, 5));
          setImmediate(() => {
            if (!socket.destroyed) socket.write(frame.subarray(5));
          });
        } else {
          group++;
          index = -1;
          socket.write(Uint8Array.of(4));
          if (group < fixture.messages.length) socket.write(Uint8Array.of(5));
        }
      }
    });
    socket.write(Uint8Array.of(5));
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const moduleUrl = new URL(
      "./cobas-c311-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(server.address().port));
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["lab"],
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
    const lab = await client.start("lab");
    const reports = [];
    for (const m of fixture.messages) {
      const report = await lab.getEvents();
      assert.equal(report.status, "ok");
      assert.equal(report.data.events.profile, "cobas-c311-new-mode-v1.3");
      assert.deepEqual(report.raw.rawMessage.raw, Uint8Array.from(m.bytes));
      assert.equal(report.raw.source.targetUserId, "fixture-owner");
      assert.equal(report.raw.frames.length, m.frames.length);
      reports.push(report.data.events);
    }
    assert.deepEqual(
      cobasC311Results(reports[0]).map((r) => r.native.value.raw),
      ["0^8.60", "      ", "9007199254740993"],
    );
    assert.equal(cobasC311Results(reports[0])[1].run, "rerun");
    assert.equal(cobasC311Results(reports[0])[2].sampleKind, "quality-control");
    assert.equal(
      reports[1].records[1].native.reagentLot.raw,
      "00000001^^00000002^",
    );
    assert.equal(
      reports[2].records[1].native.potassium.repetitions[0][7],
      "-0.06",
    );
    assert.equal(
      reports[3].records.at(-2).native.deltaAbsorbance.repetitions.length,
      57,
    );
    assert.equal(reports[4].records[1].native.requestStatus.raw, "O");
    assert.equal((await lab.getPpg()).status, "unsupported");
    assert.equal(
      writes.length,
      fixture.messages.reduce((n, m) => n + 1 + m.frames.length, 0),
    );
    assert.ok(writes.every((b) => b === 6));
    return {
      messages: 5,
      typedFields: 83,
      receiverOnly: true,
      workerHttp: true,
    };
  } finally {
    await client?.close();
    await host?.close();
    for (const socket of sockets) socket.destroy();
    if (server.listening) await new Promise((resolve) => server.close(resolve));
  }
}
