import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { readFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { atellicaResults } from "health-codec/clinical/atellica";
const fixture = JSON.parse(
  await readFile(
    new URL(
      "../../health-codec/tests/fixtures/astm-reference.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
test(
  "synthetic stop-and-wait analyzer → typed ASTM/Atellica worker → authenticated HTTP common client",
  { timeout: 15000 },
  async (t) => {
    const frames = fixture.frames.map((f) => Buffer.from(f)),
      sockets = new Set(),
      replies = [];
    let sent = 0;
    const server = net.createServer((socket) => {
      sockets.add(socket);
      socket.on("error", () => {});
      socket.on("close", () => sockets.delete(socket));
      let state = "grant",
        index = 0;
      const send = (frame) => {
        sent++;
        socket.write(frame.subarray(0, 3));
        setTimeout(() => {
          if (!socket.destroyed) socket.write(frame.subarray(3));
        }, 1);
      };
      socket.on("data", (data) => {
        for (const reply of data) {
          replies.push(reply);
          if (state === "grant") {
            assert.equal(reply, 6);
            state = "retry-corrupt";
            const bad = Buffer.from(frames[0]);
            bad[bad.length - 4] = bad[bad.length - 4] === 65 ? 66 : 65;
            send(bad);
          } else if (state === "retry-corrupt") {
            assert.equal(reply, 21);
            state = "first-good";
            send(frames[0]);
          } else if (state === "first-good") {
            assert.equal(reply, 6);
            state = "duplicate";
            send(frames[0]);
          } else if (state === "duplicate") {
            assert.equal(reply, 6);
            state = "frames";
            index = 1;
            send(frames[index]);
          } else if (state === "frames") {
            assert.equal(reply, 6);
            if (++index < frames.length) send(frames[index]);
            else {
              state = "done";
              socket.write(Uint8Array.of(4));
            }
          } else assert.fail("Unexpected response after link release");
        }
      });
      socket.write(Uint8Array.of(5));
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    t.after(async () => {
      for (const socket of sockets) socket.destroy();
      await new Promise((resolve) => server.close(resolve));
    });
    const moduleUrl = new URL("./atellica-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("port", String(server.address().port));
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["lab"],
      allowedOrigins: [],
      sockets: false,
    });
    t.after(() => host.close());
    const denied = await fetch(host.url, {
      method: "POST",
      body: encodeHealthWire({ operation: "describe" }),
    });
    assert.equal(denied.status, 401);
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(() => client.close());
    const lab = await client.start("lab"),
      report = await lab.getEvents();
    assert.equal(report.status, "ok");
    assert.equal(report.raw.source.targetUserId, "fixture-owner");
    assert.deepEqual([...report.raw.rawMessage.raw], fixture.bytes);
    assert.ok(report.raw.rawMessage.raw instanceof Uint8Array);
    const results = atellicaResults(report.data.events);
    assert.deepEqual(
      results.map((r) => r.native.value.raw),
      fixture.expected.values,
    );
    assert.equal(results[2].sampleKind, "quality-control");
    assert.equal(results[3].sampleKind, "calibration");
    assert.equal(report.raw.diagnostics.link.duplicateFrames, 1);
    assert.equal(report.raw.diagnostics.link.rejectedFrames, 1);
    assert.equal(sent, frames.length + 2);
    assert.equal(replies.filter((n) => n === 21).length, 1);
    await client.close();
    assert.equal((await host.close()).forced, false);
  },
);
