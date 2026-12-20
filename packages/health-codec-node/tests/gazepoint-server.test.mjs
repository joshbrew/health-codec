import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "Gazepoint controls/interleaved TCP → module worker → authorized HTTP/common client keeps native flags/units/int64 and raw bytes",
  { timeout: 15000 },
  async (t) => {
    const sockets = new Set(),
      commands = [];
    const rec =
      '<REC CNT="900" TIME="1.25" TIME_TICK="9223372036854775807" BPOGX="-.2" BPOGY="1.1" BPOGV="0" LPD="15" LPUPILD=".003" LPUPILV="1" HRV="1"/>\r\n';
    const cal = '<CAL ID="CALIB_START_PT" PT="1" CALX=".5" CALY=".5"/>\r\n';
    const server = net.createServer((socket) => {
      sockets.add(socket);
      socket.on("error", () => {});
      socket.on("close", () => sockets.delete(socket));
      let pending = "";
      socket.on("data", (chunk) => {
        pending += chunk.toString("utf8");
        for (;;) {
          const end = pending.indexOf("\r\n");
          if (end < 0) break;
          const line = pending.slice(0, end);
          pending = pending.slice(end + 2);
          commands.push(line);
          const id = /ID="([^"]+)"/.exec(line)[1];
          // Deliberately interleave a native record before the final ACK, then coalesce the next record/event after it.
          const response =
            (id === "ENABLE_SEND_DATA" ? rec : "") +
            `<ACK ID="${id}" STATE="1"/>\r\n` +
            (id === "ENABLE_SEND_DATA" ? rec + cal : "");
          socket.write(response.slice(0, 9));
          setImmediate(() => {
            if (!socket.destroyed) socket.write(response.slice(9));
          });
        }
      });
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    t.after(async () => {
      for (const s of sockets) s.destroy();
      await new Promise((r) => server.close(r));
    });
    const moduleUrl = new URL(
      "./gazepoint-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(server.address().port));
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["eyes"],
      allowedOrigins: [],
      sockets: false,
    });
    t.after(() => host.close());
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(() => client.close());
    const eyes = await client.start("eyes");
    const g = await eyes.getGaze();
    assert.equal(g.status, "ok");
    assert.equal(g.data.gaze.BPOGX, -0.2);
    assert.equal(g.data.gaze.BPOGV, 0);
    assert.equal(g.raw.message.data.TIME_TICK, 9223372036854775807n);
    assert.equal(g.raw.source.targetUserId, "fixture-owner");
    assert.equal(g.raw.message.attributes.HRV, "1");
    assert.equal(new TextDecoder().decode(g.raw.message.raw), rec);
    const p = await eyes.getPupil();
    assert.equal(p.status, "ok");
    assert.equal(p.data.pupil.LPD, 15);
    assert.equal(p.data.pupil.LPUPILD, 0.003);
    assert.equal((await eyes.getEvents()).raw.message.tag, "CAL");
    assert.equal(commands.length, 13);
    assert.ok(
      commands.every((line) => line.startsWith('<SET ID="ENABLE_SEND_')),
    );
    await client.close();
    await host.close();
  },
);
